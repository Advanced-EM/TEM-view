// WebGPU kernels (M8): the hot loops on the graphics card, where the browser offers WebGPU.
//
//   const g = await createGPU()            null without WebGPU (or without an adapter): callers keep the JS path
//   await g.fft2(re, im, n, inv, batch)     batched 2D FFT (Stockham radix 2), the same convention as kernels.fft2
//   g.fdScan(job)                           4D-STEM multislice (transmit × propagate, far field), a batch of probe
//                                           positions per dispatch: await r.run(from, count) → Float32 patterns
//   g.ptycho(job, data, T)                  ePIE / MS-ePIE (kernels.epieStep, msStep) from the state T of epieInit /
//                                           msInit: await r.step(T, budgetMs) (advances T.k, T.iter, T.errHist),
//                                           await r.readObject(T) (the object into T.re/T.im or T.O)
//   g.tomo(ser)                             tomography operators: await t.wbp(filtered, weights) (back-projection
//                                           of the projections filtered by tomo.filterSeries), t.sirtInit(o),
//                                           await t.sirtStep() (one iteration), await t.readX()
//
// The JS kernels (kernels.js, tomo.js) stay the reference: every GPU operator computes the same sums in the same
// discretisation (the projector gathers exactly the weights the JS projector splats), in single precision, and
// tools/gpu-check.mjs checks GPU against JS in headless Chromium. Works in a window and in a worker.
const WG = 64;
const STORAGE = 0x80, COPY_SRC = 0x4, COPY_DST = 0x8, UNIFORM = 0x40, MAP_READ = 0x1; // GPUBufferUsage

// a linear thread index over a 2D dispatch (one dimension is limited to 65 535 workgroups)
const LIN = 'let t = g.x + g.y * nw.x * 64u;';
const ENTRY = '@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g: vec3u, @builtin(num_workgroups) nw: vec3u';

// ---------------------------------------------------------------- shaders
// one radix-2 Stockham stage along x (axis 0) or y (axis 1) of a batch of n × n arrays; dir +1 forward (e^−iωt,
// as kernels.fft2), −1 inverse; the output is in natural order after log₂ n stages, scaled by `scale`. The
// twiddles e^{−2πi m/n} come from a table computed in double precision (the WGSL sin/cos are only good to ~1e-4
// on some adapters)
const FFT = /* wgsl */ `
struct P { n: u32, half: u32, ns: u32, axis: u32, total: u32, dir: f32, scale: f32, pad: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> src: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> dst: array<vec2f>;
@group(0) @binding(3) var<storage, read> tw: array<vec2f>;
${ENTRY}) {
  ${LIN}
  if (t >= p.total) { return; }
  let j = t % p.half; let line = t / p.half; let nn = p.n * p.n; let b = line / p.n; let r = line % p.n;
  var base = b * nn + r * p.n; var st = 1u;
  if (p.axis == 1u) { base = b * nn + r; st = p.n; }
  let k = j % p.ns;
  let w0 = tw[k * (p.half / p.ns)]; let w = vec2f(w0.x, p.dir * w0.y);
  let v0 = src[base + j * st]; let x1 = src[base + (j + p.half) * st];
  let v1 = vec2f(x1.x * w.x - x1.y * w.y, x1.x * w.y + x1.y * w.x);
  let d = (j / p.ns) * p.ns * 2u + k;
  dst[base + d * st] = (v0 + v1) * p.scale;
  dst[base + (d + p.ns) * st] = (v0 - v1) * p.scale;
}`;

// multislice pieces: a batch of n × n waves (one per probe position)
const MS_HEAD = 'struct P { n: u32, gridN: u32, sbase: u32, total: u32 }\n@group(0) @binding(0) var<uniform> p: P;\n';
const cmul = 'fn cmul(a: vec2f, b: vec2f) -> vec2f { return vec2f(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }\n';
const MS_INIT = MS_HEAD + /* wgsl */ `
@group(0) @binding(1) var<storage, read> probe: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> wave: array<vec2f>;
${ENTRY}) { ${LIN} if (t >= p.total) { return; } wave[t] = probe[t % (p.n * p.n)]; }`;
// wave × the slice's transmission function in the window of this position (corner: left, top)
const MS_TRANSMIT = MS_HEAD + cmul + /* wgsl */ `
@group(0) @binding(1) var<storage, read> slices: array<vec2f>;
@group(0) @binding(2) var<storage, read> corner: array<vec2u>;
@group(0) @binding(3) var<storage, read_write> wave: array<vec2f>;
${ENTRY}) {
  ${LIN}
  if (t >= p.total) { return; }
  let n2 = p.n * p.n; let b = t / n2; let q = t % n2; let y = q / p.n; let x = q % p.n; let c = corner[b];
  wave[t] = cmul(slices[p.sbase + (c.y + y) * p.gridN + c.x + x], wave[t]);
}`;
// wave × H (the Fresnel propagator, in Fourier space)
const MS_MUL = MS_HEAD + cmul + /* wgsl */ `
@group(0) @binding(1) var<storage, read> h: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> wave: array<vec2f>;
${ENTRY}) { ${LIN} if (t >= p.total) { return; } wave[t] = cmul(wave[t], h[t % (p.n * p.n)]); }`;
// the far-field intensity, centred (as kernels.fdStep)
const MS_INT = MS_HEAD + /* wgsl */ `
@group(0) @binding(1) var<storage, read> wave: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> out: array<f32>;
${ENTRY}) {
  ${LIN}
  if (t >= p.total) { return; }
  let n2 = p.n * p.n; let b = t / n2; let q = t % n2; let y = q / p.n; let x = q % p.n; let h = p.n / 2u; let w = wave[t];
  out[b * n2 + ((y + h) % p.n) * p.n + (x + h) % p.n] = w.x * w.x + w.y * w.y;
}`;

// ptychography (kernels.epieStep, msStep). ePIE is sequential (each position updates the object the next one
// reads), so one workgroup runs a chunk of positions in the visiting order. The window's FFTs run in workgroup
// memory (n² complex: 32 KB for the exhibit's 64², which desktop GPUs have): forward by decimation in frequency
// (natural order in, bit-reversed out), inverse by decimation in time (bit-reversed in, natural out), so the
// spectrum stays bit-reversed and is never reordered (the modulus and the propagator index it so). buf regions
// of n²: ePIE: 0 the exit wave before the correction · MS-ePIE: k the wave entering slice k, K + k its exit wave;
// then (MS-ePIE) WS scratch for the reductions. seq[s] = (position, left, top) of step s of this iteration;
// err[s·WS + thread] the thread's part of its Σ (|Ψ| − √I)². ptyShader(kind, n, WS) writes the shader for a window n and a workgroup of WS
function ptyShader(ms, n, WS) {
  const head = /* wgsl */ `
struct P { n: u32, gridN: u32, K: u32, start: u32, count: u32, pad0: u32, pad1: u32, pad2: u32, beta: f32, pm: f32, pad3: f32, pad4: f32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read_write> obj: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> buf: array<vec2f>;
@group(0) @binding(3) var<storage, read> probe: array<vec2f>;
@group(0) @binding(4) var<storage, read> data: array<f32>;
@group(0) @binding(5) var<storage, read> tab: array<vec2f>;
@group(0) @binding(6) var<storage, read> seq: array<vec4u>;
@group(0) @binding(7) var<storage, read_write> err: array<f32>;
const N = ${n}u; const LOG = ${Math.round(Math.log2(n))}u; const N2 = ${n * n}u; const WS = ${WS}u;
var<workgroup> sh: array<vec2f, ${n * n}>;
fn cmul(a: vec2f, b: vec2f) -> vec2f { return vec2f(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
fn cjmul(a: vec2f, b: vec2f) -> vec2f { return vec2f(a.x * b.x + a.y * b.y, a.x * b.y - a.y * b.x); } // conj(a) b
fn rev(i: u32) -> u32 { return reverseBits(i) >> (32u - LOG); }
// the frequency (y, x) of the bit-reversed spectrum at sh[t], as a flat index
fn freq(t: u32) -> u32 { return rev(t / N) * N + rev(t % N); }
// butterfly t of a stage of half-span m along an axis: the two indices in sh, and the twiddle index
// (along y, neighbouring threads take neighbouring columns: contiguous addresses, no bank conflicts)
fn bfly(t: u32, m: u32, axis: u32) -> vec3u {
  var line = t / (N / 2u); var q = t % (N / 2u);
  if (axis == 1u) { line = t % N; q = t / N; }
  let j = q % m; let i = (q / m) * 2u * m + j;
  var b = line * N; var st = 1u;
  if (axis == 1u) { b = line; st = N; }
  return vec3u(b + i * st, b + (i + m) * st, j * (N / (2u * m)));
}
// sh ← FFT(sh) (kernels.fft2, e^{−iωt}), bit-reversed out; tab[0 … n/2) the twiddles e^{−2πi m/n}
fn fwd(li: u32) {
  workgroupBarrier();
  for (var axis = 0u; axis < 2u; axis++) {
    for (var m = N / 2u; m > 0u; m = m >> 1u) {
      for (var t = li; t < N2 / 2u; t += WS) {
        let k = bfly(t, m, axis); let a = sh[k.x]; let b = sh[k.y];
        sh[k.x] = a + b; sh[k.y] = cmul(a - b, tab[k.z]);
      }
      workgroupBarrier();
    }
  }
}
// sh ← IFFT(sh) (kernels.fft2 inverse, scaled 1/n²), bit-reversed in, natural out
fn inv(li: u32) {
  workgroupBarrier();
  let sc = 1.0 / f32(N2);
  for (var axis = 0u; axis < 2u; axis++) {
    for (var m = 1u; m < N; m = m << 1u) {
      let last = axis == 1u && m == N / 2u;
      for (var t = li; t < N2 / 2u; t += WS) {
        let k = bfly(t, m, axis); let w = tab[k.z]; let a = sh[k.x]; let b = cmul(sh[k.y], vec2f(w.x, -w.y));
        if (last) { sh[k.x] = (a + b) * sc; sh[k.y] = (a - b) * sc; } else { sh[k.x] = a + b; sh[k.y] = a - b; }
      }
      workgroupBarrier();
    }
  }
}
// a sum or a maximum over the workgroup, in the scratch region R of buf (all threads get it)
fn reduce(v: f32, li: u32, R: u32, mx: bool) -> f32 {
  buf[R + li] = vec2f(v, 0.0);
  storageBarrier();
  for (var s = WS / 2u; s > 0u; s = s >> 1u) {
    if (li < s) { let a = buf[R + li].x; let b = buf[R + li + s].x; if (mx) { buf[R + li].x = max(a, b); } else { buf[R + li].x = a + b; } }
    storageBarrier();
  }
  let r = buf[R].x;
  storageBarrier();
  return r;
}
fn win(q: vec4u, t: u32) -> u32 { return (q.z + t / N) * p.gridN + q.y + t % N; }
// the modulus constraint on the spectrum in sh: Ψ ← √I · Ψ/|Ψ|; writes this thread's part of the position's error
// (summed on the host at the end of the iteration: no reduction here)
fn modulus(q: vec4u, li: u32, s: u32) {
  let h = N / 2u;
  var e = 0.0;
  for (var t = li; t < N2; t += WS) {
    let f = freq(t); let y = f / N; let x = f % N;
    let meas = sqrt(data[q.x * N2 + ((y + h) % N) * N + (x + h) % N]);
    let w = sh[t]; let amp = length(w);
    e += (amp - meas) * (amp - meas);
    var c = 0.0; if (amp > 1e-12) { c = meas / amp; }
    sh[t] = w * c;
  }
  err[(p.start + s) * WS + li] = e;
}
`;
  if (!ms) return head + /* wgsl */ `
@compute @workgroup_size(${WS}) fn main(@builtin(local_invocation_index) li: u32) {
  for (var s = 0u; s < p.count; s++) {
    let q = seq[p.start + s];
    for (var t = li; t < N2; t += WS) { let psi = cmul(obj[win(q, t)], probe[t]); buf[t] = psi; sh[t] = psi; }
    fwd(li);
    modulus(q, li, s);
    inv(li);
    // O += β · conj(P) · Δψ / max|P|²
    for (var t = li; t < N2; t += WS) { let g = win(q, t); obj[g] = obj[g] + p.beta * cjmul(probe[t], sh[t] - buf[t]) / p.pm; }
    storageBarrier();
  }
}`;
  return head + /* wgsl */ `
// Fresnel propagation of sh over one slice (tab[n/2 …] = H; back: conj H)
fn propagate(back: bool, li: u32) {
  fwd(li);
  var sg = 1.0; if (back) { sg = -1.0; }
  for (var t = li; t < N2; t += WS) { let H = tab[N / 2u + freq(t)]; sh[t] = cmul(sh[t], vec2f(H.x, sg * H.y)); }
  inv(li);
}
@compute @workgroup_size(${WS}) fn main(@builtin(local_invocation_index) li: u32) {
  let K = p.K; let gg = p.gridN * p.gridN; let R = 2u * K * N2;
  for (var s = 0u; s < p.count; s++) {
    let q = seq[p.start + s];
    // forward through the slices
    for (var t = li; t < N2; t += WS) { buf[t] = probe[t]; }
    for (var k = 0u; k < K; k++) {
      let I = k * N2; let E = (K + k) * N2; let ok = k * gg;
      for (var t = li; t < N2; t += WS) { let ex = cmul(obj[ok + win(q, t)], buf[I + t]); buf[E + t] = ex; sh[t] = ex; }
      if (k + 1u < K) {
        propagate(false, li);
        for (var t = li; t < N2; t += WS) { buf[I + N2 + t] = sh[t]; }
      }
    }
    // modulus constraint at the detector (sh holds the last exit wave)
    fwd(li);
    modulus(q, li, s);
    inv(li);
    // back through the slices: sh holds the corrected exit wave of slice k
    for (var kk = 0u; kk < K; kk++) {
      let k = K - 1u - kk; let I = k * N2; let E = (K + k) * N2; let ok = k * gg;
      var mi = 0.0; var mo = 0.0;
      for (var t = li; t < N2; t += WS) { let a = buf[I + t]; let o = obj[ok + win(q, t)]; mi = max(mi, dot(a, a)); mo = max(mo, dot(o, o)); }
      mi = reduce(mi, li, R, true); mo = reduce(mo, li, R, true);
      if (mi == 0.0) { mi = 1.0; }
      if (mo == 0.0) { mo = 1.0; }
      for (var t = li; t < N2; t += WS) {
        let g = ok + win(q, t); let d = sh[t] - buf[E + t]; let a = buf[I + t]; let o = obj[g];
        obj[g] = o + p.beta * cjmul(a, d) / mi;
        if (k > 0u) { sh[t] = a + p.beta * cjmul(o, d) / mo; } // the corrected wave entering this slice
      }
      if (k > 0u) { propagate(true, li); }
      storageBarrier();
    }
  }
}`;
}

// tomography: vol[x + N (y + N z)], proj[t][x + N v], v = (y − c) cos θ − (z − c) sin θ + c; ang[t] = (cos, sin, w)
// projector, gathered per detector bin: the weights the JS projector splats (1 − f into ⌊v⌋, f into ⌊v⌋ + 1);
// mode 1 projects a volume of ones and stores 1/row sum (SIRT's R)
const TOMO_HEAD = 'struct P { N: u32, T: u32, total: u32, mode: u32, c: f32, relax: f32, pos: u32, pad: u32 }\n@group(0) @binding(0) var<uniform> p: P;\n@group(0) @binding(1) var<storage, read> ang: array<vec4f>;\n';
const TOMO_PROJECT = TOMO_HEAD + /* wgsl */ `
@group(0) @binding(2) var<storage, read> vol: array<f32>;
@group(0) @binding(3) var<storage, read_write> out: array<f32>;
${ENTRY}) {
  ${LIN}
  if (t >= p.total) { return; }
  let N = p.N; let x = t % N; let vb = i32((t / N) % N); let k = t / (N * N); let a = ang[k]; let cs = a.x; let sn = a.y; let c = p.c;
  var s = 0.0;
  for (var z = 0u; z < N; z++) {
    let bv = c - (f32(z) - c) * sn;
    var y0 = 0; var y1 = i32(N) - 1;
    if (abs(cs) > 1e-6) {
      let lo = (f32(vb) - 1.0 - bv) / cs + c; let hi = (f32(vb) + 1.0 - bv) / cs + c;
      y0 = max(0, i32(floor(min(lo, hi))) - 1); y1 = min(i32(N) - 1, i32(ceil(max(lo, hi))) + 1);
    }
    for (var y = y0; y <= y1; y++) {
      let v = (f32(y) - c) * cs + bv; let v0 = floor(v); let f = v - v0; let iv = i32(v0);
      var wt = 0.0;
      if (iv == vb) { wt = 1.0 - f; } else if (iv + 1 == vb) { wt = f; }
      if (wt != 0.0) { if (p.mode == 1u) { s += wt; } else { s += wt * vol[x + N * (u32(y) + N * z)]; } }
    }
  }
  if (p.mode == 1u) { if (s > 1e-6) { s = 1.0 / s; } else { s = 0.0; } }
  out[t] = s;
}`;
// SIRT residual: d = p − Ax (into ax, × R), and per-workgroup sums of d² and p²
const TOMO_RESID = TOMO_HEAD + /* wgsl */ `
@group(0) @binding(2) var<storage, read> meas: array<f32>;
@group(0) @binding(3) var<storage, read> rinv: array<f32>;
@group(0) @binding(4) var<storage, read_write> ax: array<f32>;
@group(0) @binding(5) var<storage, read_write> part: array<vec2f>;
var<workgroup> sh: array<vec2f, 64>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g: vec3u, @builtin(num_workgroups) nw: vec3u, @builtin(local_invocation_index) li: u32, @builtin(workgroup_id) wid: vec3u) {
  ${LIN}
  _ = ang[0]; // (the shared layout binds the angles)
  var e = vec2f(0.0, 0.0);
  if (t < p.total) { let m = meas[t]; let d = m - ax[t]; e = vec2f(d * d, m * m); ax[t] = d * rinv[t]; }
  sh[li] = e;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) { if (li < s) { sh[li] = sh[li] + sh[li + s]; } workgroupBarrier(); }
  if (li == 0u) { part[wid.x + wid.y * nw.x] = sh[0]; }
}`;
// back-projector, gathered per voxel (the adjoint of the projector): s = Σ_t w_t [(1 − f) p_t(⌊v⌋) + f p_t(⌊v⌋ + 1)]
// mode 0: vol = s (WBP) · 1: x ← max(0, x + C s) (SIRT) · 2: of a projection of ones, C = relax / s
const TOMO_BACK = TOMO_HEAD + /* wgsl */ `
@group(0) @binding(2) var<storage, read> pr: array<f32>;
@group(0) @binding(3) var<storage, read> aux: array<f32>;
@group(0) @binding(4) var<storage, read_write> vol: array<f32>;
${ENTRY}) {
  ${LIN}
  if (t >= p.total) { return; }
  let N = p.N; let x = t % N; let y = (t / N) % N; let z = t / (N * N); let c = p.c;
  var s = 0.0;
  for (var k = 0u; k < p.T; k++) {
    let a = ang[k];
    let v = (f32(y) - c) * a.x - (f32(z) - c) * a.y + c; let v0 = floor(v); let f = v - v0; let iv = i32(v0);
    if (iv < -1 || iv >= i32(N)) { continue; }
    let pb = k * N * N + x;
    var acc = 0.0;
    if (p.mode == 2u) {
      if (iv >= 0) { acc += 1.0 - f; }
      if (iv + 1 < i32(N)) { acc += f; }
    } else {
      if (iv >= 0) { acc += (1.0 - f) * pr[pb + N * u32(iv)]; }
      if (iv + 1 < i32(N)) { acc += f * pr[pb + N * u32(iv + 1)]; }
    }
    s += a.z * acc;
  }
  if (p.mode == 0u) { vol[t] = s; }
  else if (p.mode == 1u) { var v = vol[t] + aux[t] * s; if (p.pos == 1u && v < 0.0) { v = 0.0; } vol[t] = v; }
  else { if (s > 1e-6) { vol[t] = p.relax / s; } else { vol[t] = 0.0; } }
}`;

// ---------------------------------------------------------------- the device
export async function createGPU({ powerPreference = 'high-performance' } = {}) {
  const gpu = globalThis.navigator?.gpu;
  if (!gpu) return null;
  try {
    const adapter = await gpu.requestAdapter({ powerPreference });
    if (!adapter) return null;
    // ask for large buffers when the adapter has them (a 256³ volume is 64 MB; the 4D-STEM slices can be more)
    const want = 2 ** 31;
    const requiredLimits = {
      maxBufferSize: Math.min(adapter.limits.maxBufferSize, want),
      maxStorageBufferBindingSize: Math.min(adapter.limits.maxStorageBufferBindingSize, want),
      maxStorageBuffersPerShaderStage: Math.min(adapter.limits.maxStorageBuffersPerShaderStage, 8),
      // ptychography keeps a 64² complex window in workgroup memory (32 KB) and wants up to 1024 threads
      maxComputeWorkgroupStorageSize: Math.min(adapter.limits.maxComputeWorkgroupStorageSize, 65536),
      maxComputeInvocationsPerWorkgroup: Math.min(adapter.limits.maxComputeInvocationsPerWorkgroup, 1024),
      maxComputeWorkgroupSizeX: Math.min(adapter.limits.maxComputeWorkgroupSizeX, 1024),
    };
    const device = await adapter.requestDevice({ requiredLimits });
    const info = adapter.info ?? (adapter.requestAdapterInfo ? await adapter.requestAdapterInfo() : {});
    return new GPUCompute(device, { vendor: info.vendor || '', architecture: info.architecture || '', description: info.description || '' });
  } catch { return null; }
}

// a uniform block of four-byte fields (8, or a multiple of 4 beyond): [value, 'u' | 'f'] pairs
function uniformData(fields) {
  const b = new ArrayBuffer(Math.max(32, Math.ceil(fields.length / 4) * 16)), v = new DataView(b);
  fields.forEach(([x, k], i) => (k === 'f' ? v.setFloat32(i * 4, x, true) : v.setUint32(i * 4, x >>> 0, true)));
  return b;
}
const interleave = (re, im, out = new Float32Array(2 * re.length), o = 0) => { for (let i = 0; i < re.length; i++) { out[o + 2 * i] = re[i]; out[o + 2 * i + 1] = im[i]; } return out; };

export class GPUCompute {
  constructor(device, info) {
    this.device = device; this.info = info; this.lost = false; this.pipes = new Map();
    const L = device.limits;
    this.limits = { maxBuffer: L.maxBufferSize, maxBinding: L.maxStorageBufferBindingSize, shared: L.maxComputeWorkgroupStorageSize, threads: Math.min(L.maxComputeInvocationsPerWorkgroup, L.maxComputeWorkgroupSizeX) };
    device.lost?.then(() => { this.lost = true; });
    this.label = [info.vendor, info.architecture].filter(Boolean).join(' · ') || 'WebGPU';
  }
  pipe(code) {
    let p = this.pipes.get(code);
    if (!p) { p = this.device.createComputePipeline({ layout: 'auto', compute: { module: this.device.createShaderModule({ code }), entryPoint: 'main' } }); this.pipes.set(code, p); }
    return p;
  }
  buffer(bytes, usage = STORAGE | COPY_SRC | COPY_DST) { return this.device.createBuffer({ size: Math.max(16, Math.ceil(bytes / 4) * 4), usage }); }
  upload(arr, usage) { const b = this.buffer(arr.byteLength, usage); this.device.queue.writeBuffer(b, 0, arr.buffer, arr.byteOffset, arr.byteLength); return b; }
  uniform(fields) { const d = uniformData(fields), b = this.buffer(d.byteLength, UNIFORM | COPY_DST); this.device.queue.writeBuffer(b, 0, d); return b; }
  bind(code, buffers) { const pipe = this.pipe(code); return { pipe, bg: this.device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })) }) }; }
  // one dispatch of `threads` invocations (2D when it needs more than 65 535 workgroups)
  dispatch(pass, { pipe, bg }, threads) {
    const groups = Math.ceil(threads / WG), gx = Math.min(groups, 65535), gy = Math.ceil(groups / gx);
    pass.setPipeline(pipe); pass.setBindGroup(0, bg); pass.dispatchWorkgroups(gx, gy);
    return gx * gy;
  }
  groups(threads) { const groups = Math.ceil(threads / WG), gx = Math.min(groups, 65535); return gx * Math.ceil(groups / gx); }
  async read(buf, bytes, offset = 0) {
    const st = this.buffer(bytes, MAP_READ | COPY_DST), enc = this.device.createCommandEncoder();
    enc.copyBufferToBuffer(buf, offset, st, 0, Math.ceil(bytes / 4) * 4);
    this.device.queue.submit([enc.finish()]);
    await st.mapAsync(MAP_READ);
    const out = st.getMappedRange(0, bytes).slice(0);
    st.unmap(); st.destroy();
    return out;
  }
  // a batched 2D FFT on buffer A (B is scratch, same size): the stages ping-pong and end in A (2·log₂ n stages)
  fftPlan(n, batch, A, B) {
    const lv = Math.round(Math.log2(n));
    if (1 << lv !== n) throw new Error(`FFT size ${n} is not a power of 2`);
    const tw = new Float32Array(n);
    for (let m = 0; m < n / 2; m++) { tw[2 * m] = Math.cos((2 * Math.PI * m) / n); tw[2 * m + 1] = -Math.sin((2 * Math.PI * m) / n); }
    const twb = this.upload(tw);
    const total = batch * n * (n / 2), mk = (dir, scale) => {
      const steps = [];
      let src = A, dst = B, s = 0;
      for (const axis of [0, 1]) for (let ns = 1; ns < n; ns <<= 1, s++) {
        const last = axis === 1 && ns === n / 2;
        steps.push(this.bind(FFT, [this.uniform([[n, 'u'], [n / 2, 'u'], [ns, 'u'], [axis, 'u'], [total, 'u'], [dir, 'f'], [last ? scale : 1, 'f'], [0, 'u']]), src, dst, twb]));
        [src, dst] = [dst, src];
      }
      return steps;
    };
    const fwd = mk(1, 1), inv = mk(-1, 1 / (n * n));
    return { encode: (pass, inverse = false) => { for (const st of inverse ? inv : fwd) this.dispatch(pass, st, total); } };
  }
  // kernels.fft2 on the GPU, for a batch of n × n arrays (re, im: batch·n²); returns { re, im } (Float32)
  async fft2(re, im, n, inv = false, batch = 1) {
    const A = this.upload(interleave(re, im)), B = this.buffer(8 * batch * n * n), plan = this.fftPlan(n, batch, A, B);
    const enc = this.device.createCommandEncoder(), pass = enc.beginComputePass();
    plan.encode(pass, inv); pass.end();
    this.device.queue.submit([enc.finish()]);
    const c = new Float32Array(await this.read(A, 8 * batch * n * n));
    A.destroy(); B.destroy();
    const outR = new Float32Array(batch * n * n), outI = new Float32Array(batch * n * n);
    for (let i = 0; i < outR.length; i++) { outR[i] = c[2 * i]; outI[i] = c[2 * i + 1]; }
    return { re: outR, im: outI };
  }
  fdScan(job, batch) { return new FDScanGPU(this, job, batch); }
  ptycho(job, data, T) { return new PtychoGPU(this, job, data, T); }
  // whether a ptychography job fits: the object and the 4D data in the largest buffer, the window in workgroup memory
  ptyFits(job) {
    const g = job.geom, K = job.kind === 'msepie' ? g.K : 1, m = Math.min(this.limits.maxBinding, this.limits.maxBuffer);
    return 8 * K * g.gridN * g.gridN <= m && 4 * g.N * g.N * g.n4 * g.n4 <= m && 8 * g.n4 * g.n4 <= this.limits.shared && g.n4 >= 4 && (g.n4 & (g.n4 - 1)) === 0;
  }
  tomo(ser) { return new TomoGPU(this, ser); }
  // whether a tomography job of N³ voxels and T projections fits this device's largest buffer
  tomoFits(N, T) { const v = 4 * N ** 3, s = 4 * T * N * N, m = Math.min(this.limits.maxBinding, this.limits.maxBuffer); return v <= m && s <= m; }
  fdFits(job) { const g = job.geom; return 8 * g.K * g.gridN * g.gridN <= Math.min(this.limits.maxBinding, this.limits.maxBuffer) && !job.ped; }
}

// ---------------------------------------------------------------- 4D-STEM multislice (kernels.fdStep)
const corner = (g, i) => Math.round(g.gridN / 2 + (-g.scan / 2 + (i + 0.5) * g.step) / g.dx) - g.n4 / 2;
class FDScanGPU {
  constructor(G, job, batch) {
    const g = job.geom, n = g.n4, n2 = n * n, gg = g.gridN * g.gridN;
    this.G = G; this.g = g; this.B = batch ?? Math.max(1, Math.min(256, Math.floor(2 ** 22 / n2)));
    const B = this.B, total = B * n2;
    const sl = new Float32Array(2 * g.K * gg);
    job.slices.forEach((s, k) => interleave(s.re, s.im, sl, 2 * k * gg));
    this.slices = G.upload(sl);
    this.probe = G.upload(interleave(job.pr, job.pi)); this.H = G.upload(interleave(job.prop.re, job.prop.im));
    this.corner = G.buffer(8 * B); this.A = G.buffer(8 * total); this.Bb = G.buffer(8 * total); this.out = G.buffer(4 * total);
    this.fft = G.fftPlan(n, B, this.A, this.Bb);
    const u = (sbase) => G.uniform([[n, 'u'], [g.gridN, 'u'], [sbase, 'u'], [total, 'u']]);
    const u0 = u(0);
    this.init = G.bind(MS_INIT, [u0, this.probe, this.A]);
    this.trans = Array.from({ length: g.K }, (_, k) => G.bind(MS_TRANSMIT, [u(k * gg), this.slices, this.corner, this.A]));
    this.mul = G.bind(MS_MUL, [u0, this.H, this.A]);
    this.int = G.bind(MS_INT, [u0, this.A, this.out]);
    this.total = total; this.n2 = n2;
  }
  // patterns of scan positions from … from + count − 1 (count ≤ B): Float32 count·n4², centred
  async run(from, count) {
    const { G, g, B, total } = this, c = new Uint32Array(2 * B);
    for (let b = 0; b < B; b++) { const idx = Math.min(from + b, g.N * g.N - 1); c[2 * b] = corner(g, idx % g.N); c[2 * b + 1] = corner(g, (idx / g.N) | 0); }
    G.device.queue.writeBuffer(this.corner, 0, c);
    const enc = G.device.createCommandEncoder(), pass = enc.beginComputePass();
    G.dispatch(pass, this.init, total);
    for (let k = 0; k < g.K; k++) {
      G.dispatch(pass, this.trans[k], total);
      if (k < g.K - 1) { this.fft.encode(pass, false); G.dispatch(pass, this.mul, total); this.fft.encode(pass, true); }
    }
    this.fft.encode(pass, false);
    G.dispatch(pass, this.int, total);
    pass.end();
    G.device.queue.submit([enc.finish()]);
    return new Float32Array(await G.read(this.out, 4 * count * this.n2));
  }
  destroy() { for (const b of [this.slices, this.probe, this.H, this.corner, this.A, this.Bb, this.out]) b.destroy(); }
}

// ---------------------------------------------------------------- ptychography (kernels.epieStep, msStep)
// T is the state of kernels.epieInit / msInit: the same seeded visiting order (T.rng, T.order), the same counters
// (T.k, T.iter, T.errHist, T.err); the object stays on the GPU until readObject. Single precision: the
// reconstruction follows the JS one to ~1e-4 (tools/gpu-check.mjs)
const shuffle = (order, rng) => { for (let i = order.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; } };
class PtychoGPU {
  constructor(G, job, data, T) {
    const g = job.geom, n = g.n4, n2 = n * n, gg = g.gridN * g.gridN, ms = job.kind === 'msepie', K = ms ? g.K : 1;
    // the workgroup: a power of 2, at most n²/2 (one butterfly each) and what the device allows
    let WS = 64; while (WS * 2 <= Math.min(G.limits.threads, 1024, n2 / 2)) WS *= 2;
    Object.assign(this, { G, g, ms, K, n2, gg, NN: g.N * g.N, WS, rate: null });
    const o = new Float32Array(2 * K * gg);
    if (ms) T.O.forEach((s, k) => interleave(s.re, s.im, o, 2 * k * gg)); else interleave(T.re, T.im, o);
    this.obj = G.upload(o);
    this.buf = G.buffer(8 * (ms ? 2 * K * n2 + WS : n2));
    this.probe = G.upload(interleave(job.pr, job.pi));
    this.data = G.upload(data instanceof Float32Array ? data : Float32Array.from(data));
    const tab = new Float32Array(2 * (n / 2 + (ms ? n2 : 0)));
    for (let m = 0; m < n / 2; m++) { tab[2 * m] = Math.cos((2 * Math.PI * m) / n); tab[2 * m + 1] = -Math.sin((2 * Math.PI * m) / n); }
    if (ms) interleave(job.prop.re, job.prop.im, tab, n);
    this.tab = G.upload(tab);
    this.seq = G.buffer(16 * this.NN); this.err = G.buffer(4 * this.NN * WS);
    this.u = G.buffer(48, UNIFORM | COPY_DST);
    this.pass = G.bind(ptyShader(ms, n, WS), [this.u, this.obj, this.buf, this.probe, this.data, this.tab, this.seq, this.err]);
    this.pm = ms ? 1 : T.pm;
    this.seqFor = -1; // the iteration seq holds
  }
  // advance T for about `budget` ms; returns more to do. The positions of one call go out as several dispatches in a
  // row (each ≤ ~20 ms, for GPU watchdogs) and are awaited once: the wait for the GPU (long when the page renders
  // at the same time) is paid once per call, not per dispatch. The rate (ms per position) is the best one seen,
  // since every measurement includes that wait
  async step(T, budget) {
    const { G, g, NN } = this, t0 = performance.now();
    while (T.iter < T.maxIter) {
      if (T.k === 0 && this.seqFor !== T.iter) {
        shuffle(T.order, T.rng); T.errSum = 0;
        const q = new Uint32Array(4 * NN);
        T.order.forEach((idx, s) => { q[4 * s] = idx; q[4 * s + 1] = corner(g, idx % g.N); q[4 * s + 2] = corner(g, (idx / g.N) | 0); });
        G.device.queue.writeBuffer(this.seq, 0, q);
        this.seqFor = T.iter;
      }
      const per = this.rate ?? 0.5, left = Math.max(5, budget - (performance.now() - t0));
      const want = Math.min(NN - T.k, Math.max(1, Math.round(Math.min(left, 1e4) / per))), chunk = Math.max(1, Math.floor(20 / per));
      const a = performance.now();
      for (let done = 0; done < want; ) {
        const count = Math.min(chunk, want - done);
        // (queued writes and submissions run in order: each dispatch sees its own start and count)
        G.device.queue.writeBuffer(this.u, 0, uniformData([[g.n4, 'u'], [g.gridN, 'u'], [this.K, 'u'], [T.k + done, 'u'], [count, 'u'], [0, 'u'], [0, 'u'], [0, 'u'], [T.beta, 'f'], [this.pm, 'f'], [0, 'f'], [0, 'f']]));
        const enc = G.device.createCommandEncoder(), pass = enc.beginComputePass();
        pass.setPipeline(this.pass.pipe); pass.setBindGroup(0, this.pass.bg); pass.dispatchWorkgroups(1);
        pass.end(); G.device.queue.submit([enc.finish()]);
        done += count;
      }
      await G.device.queue.onSubmittedWorkDone();
      this.rate = Math.min(this.rate ?? Infinity, (performance.now() - a) / want);
      T.k += want;
      if (T.k >= NN) {
        const e = new Float32Array(await G.read(this.err, 4 * NN * this.WS));
        let sum = 0; for (let i = 0; i < e.length; i++) sum += e[i];
        T.k = 0; T.iter++; T.errSum = sum; T.err = sum; T.errHist.push(sum);
      }
      if (performance.now() - t0 >= budget) break;
    }
    return T.iter < T.maxIter;
  }
  // the object into T (Float64, as the JS state)
  async readObject(T) {
    const { gg } = this, o = new Float32Array(await this.G.read(this.obj, 8 * this.K * gg));
    const put = (re, im, k) => { for (let i = 0, b = 2 * k * gg; i < gg; i++) { re[i] = o[b + 2 * i]; im[i] = o[b + 2 * i + 1]; } };
    if (this.ms) T.O.forEach((s, k) => put(s.re, s.im, k)); else put(T.re, T.im, 0);
  }
  destroy() { for (const b of [this.obj, this.buf, this.probe, this.data, this.tab, this.seq, this.err, this.u]) b.destroy(); }
}

// ---------------------------------------------------------------- tomography (tomo.js project / backproject)
const DEG = Math.PI / 180;
class TomoGPU {
  constructor(G, ser) {
    const N = ser.N, T = ser.angles.length, N3 = N ** 3, S = T * N * N;
    Object.assign(this, { G, N, T, N3, S, c: N / 2 - 0.5, angles: ser.angles });
    const st = new Float32Array(S);
    ser.proj.forEach((p, t) => st.set(p, t * N * N));
    this.meas = G.upload(st);
    this.angU = this.angleBuffer(ser.angles.map(() => 1));
  }
  angleBuffer(w) { const a = new Float32Array(4 * this.T); this.angles.forEach((th, t) => { a[4 * t] = Math.cos(th * DEG); a[4 * t + 1] = Math.sin(th * DEG); a[4 * t + 2] = w[t]; }); return this.G.upload(a); }
  u(mode, total, relax = 1, pos = 1) { return this.G.uniform([[this.N, 'u'], [this.T, 'u'], [total, 'u'], [mode, 'u'], [this.c, 'f'], [relax, 'f'], [pos, 'u'], [0, 'u']]); }
  submit(fn) { const enc = this.G.device.createCommandEncoder(), pass = enc.beginComputePass(); fn(pass); pass.end(); this.G.device.queue.submit([enc.finish()]); }
  // WBP: back-projection of the filtered projections (tomo.filterSeries) with the interval weights (tomo.intervals)
  async wbp(filtered, weights) {
    const { G, N, N3 } = this, st = new Float32Array(this.S);
    filtered.forEach((p, t) => st.set(p, t * N * N));
    const fp = G.upload(st), ang = this.angleBuffer(weights), vol = G.buffer(4 * N3), dummy = G.buffer(16);
    this.submit((pass) => G.dispatch(pass, G.bind(TOMO_BACK, [this.u(0, N3), ang, fp, dummy, vol]), N3));
    const x = new Float32Array(await G.read(vol, 4 * N3));
    for (const b of [fp, ang, vol, dummy]) b.destroy();
    return x;
  }
  // SIRT (tomo.sirtInit / sirtStep): R and C from projections of ones, x from 0
  sirtInit({ iterations = 30, relax = 1, positivity = true } = {}) {
    const { G, N3, S } = this;
    Object.assign(this, { iterations, iter: 0, resid: [] });
    this.x = G.buffer(4 * N3); this.colInv = G.buffer(4 * N3); this.rowInv = G.buffer(4 * S); this.ax = G.buffer(4 * S);
    this.part = G.buffer(8 * G.groups(S)); this.dummy = G.buffer(16);
    this.pProject = G.bind(TOMO_PROJECT, [this.u(0, S), this.angU, this.x, this.ax]);
    this.pResid = G.bind(TOMO_RESID, [this.u(0, S), this.angU, this.meas, this.rowInv, this.ax, this.part]);
    this.pUpdate = G.bind(TOMO_BACK, [this.u(1, N3, relax, positivity ? 1 : 0), this.angU, this.ax, this.colInv, this.x]);
    this.submit((pass) => {
      G.dispatch(pass, G.bind(TOMO_PROJECT, [this.u(1, S), this.angU, this.x, this.rowInv]), S);
      G.dispatch(pass, G.bind(TOMO_BACK, [this.u(2, N3, relax), this.angU, this.dummy, this.dummy, this.colInv]), N3);
    });
  }
  // one iteration: x ← x + λ C Aᵀ R (p − A x); returns more iterations to go
  async sirtStep() {
    const { G, S, N3 } = this;
    this.submit((pass) => { G.dispatch(pass, this.pProject, S); G.dispatch(pass, this.pResid, S); G.dispatch(pass, this.pUpdate, N3); });
    const part = new Float32Array(await G.read(this.part, 8 * G.groups(S)));
    let r2 = 0, p2 = 0;
    for (let i = 0; i < part.length; i += 2) { r2 += part[i]; p2 += part[i + 1]; }
    this.resid.push(Math.sqrt(r2 / (p2 || 1)));
    this.iter++;
    return this.iter < this.iterations;
  }
  async readX() { return new Float32Array(await this.G.read(this.x, 4 * this.N3)); }
  destroy() { for (const b of [this.meas, this.angU, this.x, this.colInv, this.rowInv, this.ax, this.part, this.dummy]) b?.destroy(); }
}
