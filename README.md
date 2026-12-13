<p align="center"><img src="icons/icon-512.png" width="128" alt="TEM-view logo: an electron beam focused through two lens pairs onto a specimen"></p>

# Seeing with Electrons

**Live exhibit: https://advanced-em.github.io/TEM-view/**

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24124292.svg)](https://doi.org/10.5281/zenodo.24124292)

**Cite:** dos Reis, R. (2026). *Seeing with Electrons (TEM-view): a physics-based transmission electron microscope simulator and digital twin.* Zenodo. https://doi.org/10.5281/zenodo.24124292 (see `CITATION.cff`; GitHub's "Cite this repository").

An interactive transmission electron microscope in the browser, built as a small science-museum exhibit.

- **3D cutaway column:** gun, condensers, scan coils, objective, apertures, projector, fluorescent screen, direct electron detector, ADF/BF detectors, EDS detector, EELS prism. The beam path reconfigures for each mode.
- **Six specimens:** gold nanoparticles on carbon, a Si/SiO₂ interface, a SrTiO₃ Σ5 grain boundary, the metal–organic framework **UiO-66**, and **graphene** (monolayer with a hole, a single Si dopant, a Stone–Wales defect, vacancies and a 5° twisted-bilayer moiré). Above ~86 kV the beam knocks carbon atoms out of graphene in TEM/STEM: watch holes nucleate and grow, then compare 60–80 kV. **UiO-66** (Zr₆ clusters + BDC linkers, Fm3̄m, a = 20.7 Å, viewed along [110], with a missing-cluster defect patch) is destroyed by radiolysis: the dose accumulates while the beam is on, the critical dose (~12 e⁻/Å² at 300 kV) falls as β² at lower voltage, and high-order diffraction spots fade first. It opens with low-dose settings and a *Move to a fresh area* button. **Proteins in ice**: apoferritin and ferritin (with its iron-oxide core) and a lipid vesicle in vitreous ice across a hole in a carbon film, set up as for single-particle cryo-EM (300 kV, no corrector, ~1.5 µm underfocus, ~30 e⁻/Å²). The proteins are weak phase objects, radiolysis destroys their finest detail after ~20 e⁻/Å² when cold, and the ice sublimes if the holder is warmed. **Specimens that change with temperature:** *helium bubbles in silicon* (as implanted, stable below ~400 °C; on heating the bubbles coalesce, then the helium escapes and leaves faceted voids that finally shrink; the He 1s→2p peak near 22 eV in low-loss EELS tracks the helium density); *SrTiO₃* turns tetragonal below 105 K (octahedral rotations double the cell, seen as a half-order Laue zone in CBED); and *CsPbBr₃ perovskite nanocubes*, orthorhombic below 361 K, tetragonal to 403 K and cubic above, whose twin walls appear on cooling through each transition and vanish on heating (½-order superlattice spots in diffraction), and which radiolysis turns into Pb nanoparticles. *MAPbBr₃ nanocubes*, the hybrid (methylammonium) perovskite, are cubic at room temperature with tumbling cations; on the liquid-nitrogen holder they turn tetragonal (I4/mcm, out-of-phase rotations) below ~237 K, pass a narrow second tetragonal phase at ~150–155 K and become orthorhombic below ~145 K, where the cations order; twin walls form and vanish with each transition, and the specimen is far more beam-sensitive than CsPbBr₃.
- **Fifteen techniques in six groups:** TEM, STEM, 4D-STEM, SAED, CBED/LACBED, EDS, EELS, Ronchigram/corrector tuning, off-axis and in-line electron holography, Lorentz TEM and Lorentz STEM for magnetic materials, and (see *3D, cryo and in situ* below) 3D ED / MicroED, tomography and single-particle cryo-EM. Each detector image is computed from a real atomic model: phase-object wave optics with a full contrast-transfer function, aberrated probes, CBED patterns per probe position, Bragg diffraction with Kikuchi lines, Fano-limited X-ray spectra, and Drude plasmons with core-loss edges.
- **Direct electron detector:** record images and patterns in counting mode instead of on the phosphor screen, and synthesize virtual BF/ABF/ADF/dark-field, **DPC**, **center-of-mass**, and live **ePIE ptychography** from the 4D dataset. The 4D data are simulated multislice (3 slices with Fresnel propagation), so single-slice ptychography shows thick-specimen artifacts, while **multislice ptychography** (MS-ePIE) fits them and reconstructs each slice in depth.
- **Aberration correction:** a Ronchigram computed from the aberrated probe on amorphous carbon; tune C1, A1, B2, A2, C3, A3 by hand (with a π/4 flat-phase readout) or run Auto-tune. Residual aberrations propagate to every probe and image.
- **CBED / LACBED:** two-beam dynamical disks with a live Kossel–Möllenstedt thickness fit, HOLZ lines that shift with lattice strain and voltage, and large-angle patterns whose lines break across the grain boundary.
- **EELS spectrometer:** a 2048-channel detector with selectable **dispersion** (0.01–1 eV per channel) and **energy offset** (drift tube). Presets for the zero loss, low loss, core loss and high loss. Each channel integrates the spectrum over its width and the detector smears it over ~2 channels, so coarse dispersion visibly broadens the **zero-loss peak** and edge onsets. The zero loss's width and position are measured live; in realistic mode it drifts by a few tenths of an eV per minute (smearing long acquisitions) until you press *Align zero loss*. The camera has a probe current, an exposure per readout and a **full well** (~16,400 electrons per channel per readout): the zero loss saturates within milliseconds at fine dispersion, and saturated channels are clipped (flat, in red) in both the expected and the recorded spectra, with read noise in each readout. **Dual EELS** records a short-exposure low-loss spectrum and a long-exposure core-loss spectrum together: the core loss is realigned frame by frame on the recorded zero loss (no drift smear), and the low loss gives the thickness t/λ, flagged as wrong when its zero loss saturates.
- **Spectrum images (EDS and EELS)** ([`js/specimage.js`](js/specimage.js)): a full spectrum at every pixel of a 16², 32² or 64² scan, recorded row by row with drift, dwell, probe current, dose per pixel and (EELS) detector saturation. Any element or energy window becomes a map afterwards (EDS line windows with interpolated background; EELS power-law background fitted pixel by pixel), any pixel's spectrum can be read, and the cube exports as Ripple (.rpl + .raw, for HyperSpy) or in the .npz data.
- **Acquire:** the camera button above the detector (or `I`, or the panels) records what the detector shows as a numbered acquisition, with its data and settings; on beam-sensitive specimens it spends a dose. Acquisitions collect in a gallery for this session, each downloadable as PNG or NumPy `.npz`.
- **Specimen holders and temperature** (all modes): room temperature, a liquid-nitrogen cryo holder (grid ~90–300 K), a liquid-helium cryo holder (tip 4.2 K, grid ~8–15 K with ±1.5 K fluctuations), and a MEMS heating holder (up to ~1470 K, reading accurate to ~1 %). The specimen's real temperature differs from the setpoint and fluctuates, and it drives:
  - *radiolysis*: critical dose ×3–4 at liquid-nitrogen temperature, ~20–50 % more with helium, and falling when hot; knock-on damage is unaffected;
  - *atomic vibrations* (Einstein model, u_rms 0.047 Å zero-point → 0.08 Å at 293 K → 0.15 Å at 1000 K): atom width and Debye–Waller damping in images, diffraction and CBED, and thermal-diffuse scattering into HAADF;
  - *thermal expansion* per material (gold +1 % at 1000 K and −0.3 % at 10 K; graphene and UiO-66 contract when heated), which moves CBED HOLZ lines;
  - *ice*: vitreous ice crystallizes irreversibly above ~140 K and sublimes above ~165 K;
  - *thermal effects*: hydrocarbon contamination desorbs from hot graphene and its vacancies heal; UiO-66 decomposes above ~720 K and proteins above ~315 K;
  - *drift*: each holder's own drift plus settling after insertion, cooling or a temperature step.
- **Zernike phase plate** (TEM): a π/2 plate in the back focal plane turns −sin χ into cos χ, so weak phase objects show strong contrast in focus, with the characteristic halos below the cut-on frequency.
- **Lorentz microscopy (magnetic materials):** the objective lens is off and a Lorentz lens images the specimen at micrometre fields of view. Specimens:
  - a permalloy disc with a magnetic vortex;
  - a permalloy rectangle with Landau flux-closure domains;
  - an FeGe lamella whose state follows temperature and the objective-lens field along the beam: helical, skyrmion lattice, field-polarized, or paramagnetic above Tc.

  The magnetic (Aharonov–Bohm) and electrostatic phases are computed from the magnetization and thickness. *Lorentz TEM*:
  - Fresnel images at a chosen defocus and illumination divergence;
  - Foucault images through a displaced aperture in the back focal plane, which is shown alongside;
  - an induction map reconstructed by the transport-of-intensity equation from images at ±defocus.

  *Lorentz STEM*: differential phase contrast on a four-segment detector, with the probe-size versus sensitivity trade-off and segment saturation.
- **Electron holography:** *Off-axis*: a Möllenstedt biprism overlaps the object wave with a vacuum reference wave; the hologram's Fourier transform shows the center band and sidebands, and the selected sideband is reconstructed into amplitude, phase and phase contours, with optional numerical removal of the lens aberrations. Biprism voltage trades fringe spacing and overlap width against fringe contrast, and the phase precision (2π/N) follows from contrast and dose. *In-line*: a focal series is recorded and the exit wave is recovered by iterative focal-series reconstruction, with a live convergence curve; the focal range controls how well slowly varying phase is recovered.
- **Results panel:** enlarge it in place (`X`) or open it in a separate window for a second screen.
- **Digital twin, across all modalities:**
  - *Instrument profile*: the parameters that belong to one particular microscope, each used by the modes it affects:

    | Modes | Profile parameters |
    | --- | --- |
    | TEM, in-line holography | energy spread, Cc, Cs, illumination angle, HV and lens stability (focal spread, information limit) |
    | TEM, STEM, spectrum-image maps | magnification calibration |
    | STEM, EDS/EELS maps | effective source size, scan aspect ratio and shear |
    | SAED, STEM detectors, 4D-STEM, CBED, Ronchigram | camera-length calibration; projector ellipticity (SAED) |
    | EDS | detector resolution at Mn Kα |
    | EELS | energy spread |
    | Off-axis holography | fringe contrast μ₀ and coherence width |

    Three generic presets (200 kV Schottky with corrector, 300 kV cryo-TEM, 300 kV cold-FEG STEM), plus an editor for your own values.
  - *Calibrate from data*, one fit per modality, in the browser (files never leave it):

    | Modality | Data | Measures |
    | --- | --- | --- |
    | TEM | image of an amorphous film (.mrc, .npy, .png, .jpg, .tif) | defocus, two-fold astigmatism (Thon rings) |
    | TEM / STEM | atomic-resolution image of a single crystal with a known spacing | magnification; STEM scan aspect and shear |
    | Diffraction | ring pattern of a gold, aluminum or silicon standard | camera length, projector ellipticity |
    | 4D-STEM, CBED, Ronchigram | vacuum pattern at a known convergence angle | mrad per pixel (camera length) |
    | EDS | spectrum with known, isolated lines | resolution at Mn Kα, energy gain and offset |
    | EELS | zero-loss peak | gun energy spread |
    | Off-axis holography | vacuum hologram | fringe spacing and contrast |

    Every tab can also simulate data from a "mystery" instrument with hidden miscalibrations, so the fits can be tried and checked. On such data they recover magnification, scan aspect and shear to ~0.02 %, defocus to ~2 nm, camera length to <1 %, detector angles to <0.1 %, energy spread to ~0.01 eV, EDS resolution to ~4 % and fringe contrast exactly.
  - *Sessions*: save and load the complete state, profile and calibrations as JSON.
  - *Export*: what the detectors recorded in the current mode as a NumPy `.npz` (images, 4D datacube, spectra, holograms, focal series) with `metadata.json` (calibrated pixel sizes, optics, state).
  - *Headless*: the simulator runs without a browser: `node tools/headless.mjs --mode tem --spec bio --cryo --df -1500 --out tem.npz` (or `--holder lhe --temp 4.2`, `--holder heat --temp 1000`), or `--session file.json` to replay a saved session.
- **Control panel:** a physical panel laid out like a microscope's hand panels (focus, magnification, intensity, multifunction knobs, stage joystick) drives the exhibit through the Gamepad API, with no drivers; ordinary game controllers work as a stand-in. Knob functions follow the mode (magnification becomes camera length in diffraction, a context knob sets convergence, selected area, biprism voltage or temperature). A heads-up display shows the multifunction mode and the last change; the panel dialog (gamepad icon) shows live input and remaps axes and buttons. Without hardware, the **on-screen panel** (key `V`, or the panel dialog) offers the same console with keyboard and mouse: Q/W focus, A/S magnification, Z/X intensity, H/L and K/J multifunction, O/P context knob, arrow keys for the stage, Tab for the multifunction mode (stigmator, image shift, tilt; in the Ronchigram with the corrector on also coma B2, three-fold A2, four-fold A3 and Cₛ, each as an X/Y vector), F fine/coarse, B wobbler, G optimal focus, `,`/`.` mode (Shift = 5 detents); knobs also turn by dragging or scrolling. It docks over the page (draggable) or pops out into its own window, for a second screen. The physical **TEM-view Console** is in development.
- **Training scenarios and behavior telemetry (research pilot):** The **Training** button at the top of the controls (or `T`) opens training scenarios: tasks that start a task with a hidden, seeded misalignment that the user must find: **Focus and stigmate** (TEM, gold: correct an unknown two-fold astigmatism and reach Scherzer defocus) and **Tune the corrector** (Ronchigram: null hidden C1, C3, A1, B2, A2, A3, up to a few µm of coma and three-fold, until the flat area reaches 30 mrad, with auto-tune disabled; corrector knobs cover C1 ±300 nm, Cₛ ±200 µm, A1 500 nm, B2 and A2 8 µm, A3 80 µm with 0.1° angles). The user only sees the image; the exhibit keeps the truth (wave-aberration phase error against the Rayleigh quarter-wave limit, residual terms, dose) and asks the user to rate the result and name the cues they used before revealing how good it really was. Recording is **opt-in** for each scenario, stores no personal data (an anonymous random id and a self-reported experience level) and never leaves the browser: the session downloads as JSON (`tem-view-telemetry/1`: every setting change with its input source, mouse, keyboard, panel or controller, snapshots every 0.5 s, acquisitions, judgments, hidden metrics). *Replay a session* plays a file back with a scrubber, the true score over time and the action log. `python3 tools/analysis/sessions.py sessions/*.json --plot score.png --csv summary.csv` summarizes sessions: duration, time to success, changes per setting and input, the order of operations (stigmate → focus → …) and how far the user's judgment was from the truth. **To Hugging Face:** [`hf/`](hf/README.md) turns sessions into a dataset (`sessions` and `steps` tables for imitation learning and judgment models), pushes it to a private dataset repo, and includes a session collector: a free Cloudflare Worker (`hf/worker`) or a Hugging Face Space on a paid plan (`hf/space`). Visitors who choose *Record and share* on the consent screen send their session automatically when the task ends; *Record only* keeps it local unless they send it from the result screen. `js/config.js` holds the collector address; leave it empty to keep everything local.
- **Usage metrics:** TEM-view, Ruska 1933, Scanning 1938–2002 and Electron Explorer (online, not in kiosk mode: time per sample, mission and language; beam, pictures, hints, questions, parts, read-aloud and missions) count how they are used, anonymously ([`privacy.html`](privacy.html) is the disclosure; a one-line notice links to it on the first visit). One record per page visit (`tem-view-usage/1`, [`js/usage.js`](js/usage.js)): time in view, time in each mode and specimen (or instrument, mission and era), counts of acquisitions, plates, training tasks, Python, voice, AI, agent and structure loads, the kinds of input, the device class, a rounded window size, the language and the referring site. It goes to the collector Worker's `/usage` a minute after the page opens, once a minute while it changes, and when the page is hidden. The Worker adds the city-level location Cloudflare derives from the connection and a daily visitor key (an HMAC of the address with a secret salt and the date); it stores no IP address. Records stay in a Cloudflare D1 database for 90 days and are committed each day to a private Hugging Face dataset as `usage/<year>/<day>.jsonl`. No cookies or stored identifier. Off on localhost (add `?track` to test), with Do Not Track or Global Privacy Control, with `?notrack` (for kiosks), or after *Turn off* on the notice or the privacy page. TEM-view Kids counts nothing. `python3 tools/analysis/usage.py usage/2026/*.jsonl --map map.html --csv visits.csv` summarizes the files: visits and visitors per day, countries and cities, time, modes, features and devices, and a map.
- **Voice and AI agents:**
  - **Typed commands:** the command bar above the results, shown with the **AI mode** (brain) button at the top of the controls or with `/`, and hidden with Esc, takes the same commands, with history (↑/↓) and suggestions. Near misses ("swich to stm", "defocs minus 80") are spell-corrected against the microscope's vocabulary and **confirmed before they run** ("Did you mean *switch to STEM*?"): click, or say or type "yes", "no", or "the second one".
  - **Analyses** of what is on screen, compared with the simulator's true settings ([`js/analyze.js`](js/analyze.js)):

    | Command | Analysis | emskills skill |
    | --- | --- | --- |
    | "fit the CTF", "what is the defocus?" | `fit_ctf` | ctf-fitter |
    | "index the rings", "measure the d-spacings" | `fit_lattice` | lattice-dspacing |
    | "which edges are there?" | `identify_edges` | eels-edge-id |
    | "fit the EDS peaks" | `fit_eds` | not in the registry (edax-phase-map is related) |
    | "what is the energy spread?" | `fit_zlp` | not in the registry |
    | "measure the fringes" | `fit_hologram` | not in the registry |
  - **Voice commands:** hold `M` (or the microphone button, the on-screen panel's Talk key, or the Console's talk key) and speak a command, such as "switch to STEM", "load graphene", "defocus minus fifty", "cool to 90 kelvin" or "acquire". The grammar is in [`js/voice.js`](js/voice.js). The browser's speech recognition does the listening; in Chrome and Edge that happens on Google's or Microsoft's servers, and the exhibit asks for consent the first time.
  - **AI agents:** [`tools/temview-mcp`](tools/temview-mcp/README.md) is an MCP server. With it, an agent (for example with [emskills](https://emskills.org)) can run the twin headlessly, or drive an open exhibit after the visitor clicks *Connect agent*: read the state, change settings, acquire data, and answer spoken questions out loud. The twin is also the `tem-view-twin` skill in the emskills registry.
  - **Python scripting:** [`tools/temview-py`](tools/temview-py/README.md) scripts the microscope from Python: set the optics, acquire NumPy data with calibrations, run analyses, and test automation against a hidden misalignment (challenges scored from the true optics). The same script runs in the exhibit's Python IDE (the terminal button at the top of the controls, or <kbd>P</kbd>; Python runs in the browser through Pyodide), headless on a desktop, or driving an open exhibit.
- **Phones and tablets:** below 1100 px the exhibit becomes one scrolling page: title, a sticky swipeable mode bar, the column, the results, then the explanation (folded to a few lines) and the controls (sections fold). Vertical swipes scroll the page; horizontal drags rotate the column or move the stage, and pinch zooms.
- **Educational ↔ realistic toggle:** a clean, labeled, false-color view, or Poisson shot noise, grayscale detectors, accumulating counts and log spectra.
- **Voice narration:** a speaker button on every component card and on the mode panel, plus an *Auto-narrate* toggle (`N`) that reads each mode and component as you open it. Two levels, **General** (for a broad audience) and **Physics** (equations, limits and metrology, in words), each in a **female** or **male** voice. Clips are generated with ElevenLabs into `audio/narration/<voice>/<level>/` (`ELEVENLABS_API_KEY=… node tools/narrate.mjs`, which only regenerates changed scripts); any clip not yet generated falls back to the browser's speech synthesis.
- **Ruska 1933** ([`ruska/`](ruska/index.html)): a companion exhibit for the [Electron Microscopy Museum Nuremberg](http://www.worldwidemicroscope.com/TEMs_SEMs/), where visitors drive the first electron microscopes. Four missions: Knoll and Ruska's two-coil tube of 7 April 1931 (a platinum grid at 3.6 × 4.8 ≈ 17.4×, before the beam burns it), Ruska's November 1933 column (beat the light microscope on a carbonized cotton fibre, following his own setup procedure from *Z. Physik* 87, 580, 1934), Krause's 1937 diatom test, and free exploration with the 1935 fly wing. The physics: Busch lenses (f ∝ U/(NI)²), so the high voltage's drift and ripple defocus the image; magnetic image rotation; a cold-cathode gas discharge whose current pulls the voltage down and sometimes bursts out; an intermediate screen with a hole that bounds the final field; Earth's field, corrected with a hand magnet; brightness ∝ 1/M², so the condenser heats, chars and burns specimens; mercury-pump bumps and thermal drift that smear plates. Each plate is scored by Ruska's edge measure (d = 2z/M). A brass 3D column after the museum's model, with a live cutaway of the beam. In English and German (EN/DE switch, `?lang=de` for a kiosk, otherwise the browser's language); the German text uses Ruska's own 1934 terms (*Entladungsrohr mit Kühlkörper*, *Zwischenbildschirm*, *Bildbegrenzungskreis*). The **TEM-view Console** (or a TEM-view panel or any game controller, same protocol as the main exhibit) drives it: focus dial → objective (fine/coarse), magnification → projector, intensity → condenser, context → high voltage, multifunction → hand magnet, joystick → stage, ACQUIRE → plate; the Console button shows live input and remaps every knob, and the on-screen-panel keys (Q/W, A/S, Z/X, O/P, H/L, J/K, arrows, I) work from a keyboard.
- **Scanning 1938–2002** ([`scanning/`](scanning/index.html)): the history of the scanning transmission electron microscope in three instruments, as a companion to Ruska 1933.
  - **von Ardenne, 1938:** a thermionic gun, a demagnified probe and film on a drum. The visitor balances probe size, current, exposure and specimen drift.
  - **Crewe, 1970:** a cold field-emission gun in ultra-high vacuum (pump, bake, flash the tip). Single uranium atoms on carbon appear in annular dark field and in Crewe's elastic/inelastic ratio signal.
  - **IBM's corrected VG HB501, 2002:** built upside down, with the gun at the bottom and the beam going up. The visitor tunes the corrector on a live Ronchigram and resolves silicon dumbbells 0.78 Å apart.

  The physics:
  - one probe model for all three eras: brightness against current, a diffraction-limited core within the aberration-free angle, and a halo for the rest;
  - a scan that builds line by line, with shot noise or film exposure and drift.

  There are seven missions plus free exploration. The page is in English. `node scanning/test.mjs` checks the physics.
- **Electron Explorer** ([`kids/`](kids/index.html)): a cartoon version for K-12 students and museums. Samples drawn to scale from shapes (pollen, a bacterium attacked by phages, gold nanoparticles, graphene with a silicon dopant, and a diatom from a sample pack) that reveal finer detail as you zoom, from ~400 µm down to single atoms. Only the basics: beam on/off, three lenses (brightness, focus, zoom), a stage and a camera. Some real behavior is kept: focus blur grows with magnification, a new sample needs refocusing, a dim beam gives a grainy picture, and squeezing the beam shrinks the lit spot and cooks pollen and bacteria. Missions with a guide (Zip the electron), hints with an arrow to the target, a "How small is it?" ladder, a sticker book of snapshots (rated 1–3 stars), cartoon / grey / phosphor-green colors, *Easier to see* (high contrast, bigger text, calm motion) and notes for teachers. The **TEM-view Console** (or any game controller, or the keyboard: Q/W, A/S, Z/X, arrows, B, I) drives it, with an on-screen Console that mirrors it.
  - **Five languages:** English, Spanish, Brazilian Portuguese, French and German (`?lang=pt`, otherwise the browser's language). Code strings are `[English, Spanish]` pairs; the other languages are in [`kids/lang/`](kids/lang), keyed by the English text, and `node tools/kids-i18n-check.mjs` lists anything missing.
  - **Voices:** with *Read aloud* on, Zip speaks in a girl's or a boy's voice per language (ElevenLabs; set in `VOICES` in [`kids/lines.js`](kids/lines.js)). `ELEVENLABS_API_KEY=sk_… node tools/narrate-kids.mjs` records new or changed lines into `kids/audio/<lang>/<voice>/` (English and Spanish with Multilingual v2, the others with Flash v2.5; `--list` shows what is left and its cost). Lines without a clip use the browser's most natural voice.
  - **Museums** ([`kids/museums.html`](kids/museums.html)): `?kiosk` locks the page down (no links out, right-click, selection or page zoom) and starts over behind an attract screen with a button per language. A staff menu (hold the Zip logo 3 s, or Ctrl+Alt+S, then the PIN, 1933 by default) sets languages, voice, volume, reset time, colors, accessibility defaults, sample packs and take-home stickers, saves everything for offline use, and keeps anonymous visitor numbers only on that device: daily totals of visits, engaged visits, stay, starting hour, mission progress, pictures, stickers, questions, read-aloud, accessibility, languages, samples and kind of control. [`kids/report.html`](kids/report.html) (staff menu → *Open the report*) turns them into headline numbers, charts and tables for any period, to print or save as PDF; exports (CSV, or JSON from [`kids/visits.js`](kids/visits.js)) from several kiosks can be combined in one report. With the museum's agreement, staff can turn on *Send the daily totals*: the kiosk posts them to the collector Worker's `/kiosk` ([`kids/share.js`](kids/share.js), [`hf/worker/src/kiosk.js`](hf/worker/src/kiosk.js)), which keeps them per kiosk and day and commits a nightly snapshot to the private usage dataset; `python3 tools/analysis/kiosks.py --hf` (or `--d1`, live) pulls and summarizes them. After a snap, visitors can print a sticker (silently with Chrome's `--kiosk-printing`) or scan a QR code that opens [`kids/sticker.html`](kids/sticker.html), which redraws the picture on their phone from a few numbers in the address (the QR encoder is [`kids/qr.js`](kids/qr.js)).
  - **Version 1.0:** the release number is in [`kids/version.js`](kids/version.js) (footer, staff menu, usage records) and the release notes in [`kids/changelog.html`](kids/changelog.html); raise both with every release. It installs as an app ([`kids/manifest.webmanifest`](kids/manifest.webmanifest), icons in `kids/icons/`, offline through `sw.js`). Short laptop windows (a 1366 × 768 Chromebook) get the fit layout too, with the readouts beside the porthole below 720 px of height. For schools: [`kids/educators/privacy.html`](kids/educators/privacy.html) says what is and is not collected.
  - **Tablets and kiosks:** on touch screens 600 px or more on their short side, in windows at most 900 px tall and at least 1000 px wide, and always with `?kiosk`, the page switches to a "fit" layout (`body.fit`, set by the first script in [`kids/index.html`](kids/index.html)): the lab fills exactly one screen, the porthole takes the room that is left, and the side column scrolls inside itself; landscape puts Zip and the missions on the right, portrait on top. `?fit` forces it on any screen, `?fit=0` turns it off. Phones and desktops keep the scrolling page.
  - **Sample packs** ([`kids/packs/`](kids/packs/README.md)): a museum adds a sample with a `pack.json` and its images (SVG or real micrographs), with texts, "What's this?" answers and a mission in each language.
  - **Educators** ([`kids/educators/`](kids/educators/guide.html)): a printable worksheet in five languages with an answer key, and a field-trip guide with a 45-minute plan, discussion questions and the NGSS alignment.
- **Experiments:** *One electron at a time* (watch the pattern build from single electron arrivals) and *Fly down the column*.

## 3D, cryo, compute and in situ

One technique registry ([`js/registry.js`](js/registry.js)) feeds the exhibit, scripts, the headless runner, the MCP server and the Python package, so they always list the same techniques. Modifiers attach by capability instead of adding modes: **precession** works with SAED, CBED and 4D-STEM (SPED, with orientation and phase maps), and the **Zernike phase plate** with phase-contrast imaging. Sessions (format v2) store the technique, its modifiers, the acquisition plan and the environment, and still read v1 files.

- **3D ED / MicroED:** continuous-rotation or stepped series, or precession-assisted (PEDT). Frames are indexed, merged with Friedel or Laue symmetry, and reported with completeness and the missing wedge. A 3D view turns the whole reciprocal lattice (drag, or set yaw and pitch): recorded reflections filled, unrecorded hollow, the rotation axis drawn, so the missing cone can be seen from any direction.
- **Tomography:** HAADF or bright-field tilt series (linear or Saxton schemes), with dose per projection, tilt jitter and alignment. Reconstruction by weighted back-projection or SIRT, with the elongation the missing wedge causes, predicted and measured. A 3D view turns the reconstruction to any direction (brightest voxel or sum along the view).
- **Single-particle cryo-EM:** apoferritin (octahedral, about 480 kDa) and β-galactosidase (a tetramer of about 465 kDa). Low-dose micrographs with CTF and damage; particles are picked with a matched filter, classified and averaged in 3D. Resolution comes from the FSC of two half maps; a directional FSC shows preferred orientation. The same two particles are specimens of their own (pseudo-atoms in protein proportions, in vitreous ice), so TEM, STEM, EELS, tomography and 3D ED image the structure SPA reconstructs.
- **Data, dose and compute estimator** ([`js/footprint.js`](js/footprint.js)): for each technique's real acquisition plan it gives the raw and compressed data size, acquisition time, dose against the specimen's critical dose, analysis memory, and where the analysis can run (browser, local GPU or HPC). It also sizes in situ movies.
- **Compute path:**
  - In the browser, Web Workers and WebGPU kernels ([`js/gpu.js`](js/gpu.js): FFT, multislice, WBP, SIRT) run, with a JavaScript fallback.
  - A **Status** section at the end of the controls measures the local resources and limits the heaviest simulations to them.
  - **Tier 2:** a lab computer running [`temview-connect`](tools/connect/) (jobs, live progress over SSE, previews; reconstruct and simulate-series job kinds).
  - **Tier 3:** a `temview-job/1` bundle with a Slurm template, run by [`tools/hpc/run_job.py`](tools/hpc/). The runner writes .npz, OME-Zarr and HDF5. The exhibit loads .npz and OME-Zarr results back into its viewers with their provenance; HDF5 opens in Python.
- **In situ environments, under every technique:** holders, cells and chips are described by their physics only (window material and thickness, window size, gap, pressure, electrode layout, limits), never by product names.
  - *Windows* ([`js/environment.js`](js/environment.js)): amorphous SiNₓ, graphene or amorphous carbon membranes above and below the specimen add phase noise, diffuse rings, plural scattering, EELS edges and EDS lines. Each holder sets its tilt range, and so the missing wedge.
  - *Liquid cell* ([`js/liquid.js`](js/liquid.js)):
    - SiNₓ static or flow cells, or graphene pockets;
    - the windows bulge (Vlassak–Nix) and burst at their fracture stress;
    - resolution falls with liquid thickness, with the top–bottom effect between TEM and STEM;
    - radiolysis makes bubbles above a dose-rate threshold; gold particles grow from a precursor and move by hindered Brownian motion.
  - *Gas cell and ETEM* ([`js/gas.js`](js/gas.js)):
    - a windowed cell (to about 1 bar) or an open differentially pumped column (to 20 mbar);
    - image contrast falls as exp(−nσL), with a diffuse background in diffraction;
    - gas-phase EELS edges with their π* peaks, and gas lines in EDS;
    - with the heating chip, gold sinters and SrTiO₃ is reduced in H₂ and re-oxidised in O₂.
  - *Biasing* ([`js/bias.js`](js/bias.js)):
    - two- or four-terminal electrodes or a tip facing a plane, with a 2D potential solver and the stray field in the vacuum around the chip;
    - a circuit with contact and series resistance, leakage and compliance, swept or DC;
    - breakdown, contact burn-out and electromigration;
    - Joule heating and an I–V trace;
    - the field appears in off-axis holography (the phase across the gap returns the specimen's voltage), Lorentz, 4D-STEM centre of mass and DPC, and shifts patterns and defocused images;
    - with the liquid cell, the electrode potential deposits or dissolves gold.
  - *In situ movies* ([`js/insitu.js`](js/insitu.js)): a timeline of temperature, pressure, bias and dose-rate ramps; frames recorded in simulated time with the holder's drift (and thermal drift during ramps); each frame exported with its time, environment and true drift.
  - *Calibrated kinetics, and your own calibration* ([`js/kinetics.js`](js/kinetics.js), [`js/insitu-cal.js`](js/insitu-cal.js)):
    - every rate constant carries a unit, an uncertainty, a source and a label (literature, calibrated or trend);
    - by default, silver nucleation (threshold dose rate and induction dose) is calibrated to Woehl et al. 2012, and gold coarsening on a heating chip (Eₐ and onset) to Horwath et al. 2022;
    - fit the remaining trend parameters, or replace the published ones, with your own measured series (a CSV, with the measured temperature as input). The profile saves with the session, so the simulator becomes a digital twin of your experiment. See [`tools/calibrate/`](tools/calibrate/README.md).

Each of these has a check in [`tools/`](tools/) (`*-check.mjs`) that CI runs. For example, `bias-check` integrates the holographic phase across a biased gap and recovers the applied voltage, and `insitu-check` measures drift from the frames and compares it with the model.

## Run

ES modules need to be served over HTTP (not opened as `file://`):

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765. Three.js and the fonts are in the repository (`vendor/`, `fonts/`, copied by `node tools/vendor-offline.mjs`), so the exhibits run without an internet connection; only the Python editor loads Pyodide online. A service worker ([`sw.js`](sw.js)) keeps them running offline once loaded; it is off on localhost unless `?sw` or Electron Explorer's kiosk mode.

To publish, push this folder to a GitHub repository and enable **Pages** on the main branch; no build step is needed. Before each release, run `node tools/stamp.mjs`: it stamps a version onto every module and the stylesheet in `index.html`, `kids/index.html` and `kids/sticker.html` (with `kids/lang/`), and the Ruska and Scanning modules, so browsers load the new code instead of a cached copy.

## Virtual reality (experimental)

On a browser with WebXR immersive VR (for example a Meta Quest), a **VR** button appears and puts the microscope on a table in front of you; where AR passthrough is available you can also place it in your room. Look at the column, pick up the knobs, and open panels from the wrist menu: the control console (six knobs, stage pad, mode, focus, acquire), live detector screens at the base of the column, a Data panel, the Python editor, the acquired-shots gallery, training and narration. Every panel has a close button, and *Hide all* clears the room. *Realistic* switches to shot noise and real detectors.

This view has been tested with a mouse-driven preview, not yet on a headset; ray pointing, grips, hand tracking, comfort and frame rate on a standalone headset are unverified. The button stays hidden on devices without WebXR. `?vrdemo` shows it anywhere and runs the mouse preview.

## Controls

Drag the column to orbit and scroll to zoom. Keys `1`–`9` and `0` switch modes, `Space` pauses, `C` toggles clarity, `L` toggles labels, `R` resets the view, `N` toggles narration, `X` enlarges the results panel, `V` opens the on-screen control panel, `I` acquires, `T` opens training, hold `M` to talk, `[` and `]` hide or show the explanation and controls panels (or the ‹ › buttons; a tab at the screen edge brings them back). Drag the detector image to move the stage and scroll it to change magnification (in diffraction, dragging tilts the crystal). In EDS, click a peak to map it; in EELS, drag the spectrum to move the energy window. In 4D-STEM, hover the image to read patterns and drag on the pattern to reshape the detector.

## Code map

| File | Role |
| --- | --- |
| `js/physics.js` | Electron optics, FFT, specimen models (Au/C, Si/SiO₂, SrTiO₃ Σ5 with its 105 K transition, graphene, UiO-66, He bubbles in Si, CsPbBr₃ and MAPbBr₃ nanocubes), X-ray and EELS tables |
| `js/sim.js` | Per-mode signal computation, 4D acquisition, DPC, ptychography, spectrum-image accumulation |
| `js/techniques.js` | Ronchigram & corrector, CBED/LACBED |
| `js/holography.js` | Off-axis and in-line (focal-series) electron holography |
| `js/lorentz.js` | Lorentz TEM (Fresnel, Foucault, TIE) and Lorentz STEM (DPC) of magnetic specimens |
| `js/abtem.js`, `tools/abtem-bridge/` | Bridge to [abTEM](https://github.com/abTEM/abTEM) ([docs](https://abtem.readthedocs.io/); Madsen & Susi, *Open Research Europe* 1, 24 (2021), [doi:10.12688/openreseurope.13015.2](https://doi.org/10.12688/openreseurope.13015.2)): the current state as a reference multislice simulation (TEM, STEM, 4D-STEM, SAED, CBED); also published as the stand-alone [temview-abtem](https://github.com/Advanced-EM/temview-abtem) |
| `js/vr.js` | Optional WebXR view (experimental): tabletop microscope, control console, floating panels, AR passthrough |
| `js/profile.js` | Instrument profile, presets, focal spread |
| `js/state.js` | Default state and the keys a session stores |
| `js/calibrate.js`, `js/calibui.js` | Thon-ring and zero-loss fits, file readers (.mrc, .npy, images), calibration dialog |
| `js/export.js`, `js/npy.js` | Data export to NumPy `.npz` |
| `tools/headless.mjs` | Run the simulator in Node and save `.npz` |
| `js/panel.js` | Hardware control panel and game controllers (Gamepad API) |
| `js/vpanel.js` | On-screen control panel (keyboard, mouse, touch; docked or popped out) |
| `js/acquire.js` | Acquisitions and their gallery |
| `js/voice.js`, `js/agent.js` | Command grammar, spelling correction and confirmation, push-to-talk; bridge to an AI agent |
| `js/analyze.js` | Analyses of the live data (CTF, indexed d-spacings, EELS edges, ZLP, EDS, hologram), named after emskills tools |
| `tools/temview-mcp/` | MCP server for agents: headless simulation and live control of the exhibit |
| `tools/temview-py/` | Python package `temview`: scripting, headless or live, with examples and tests |
| `js/scripting.js`, `js/ops.js`, `js/ide.js` | the script calls shared by every backend, the instrument operations without a screen, and the in-browser Python IDE |
| `js/telemetry.js` | Opt-in session recorder (`tem-view-telemetry/1`) |
| `js/usage.js`, `privacy.html` | Anonymous usage metrics (`tem-view-usage/1`) and the privacy disclosure |
| `js/scenarios.js` | Training scenarios with hidden misalignments, judgment, reveal, replay |
| `js/config.js` | Deployment settings (where shared sessions and usage metrics go; empty = local only) |
| `hf/build_dataset.py`, `hf/worker/`, `hf/space/` | Hugging Face dataset builder; session collector as a Cloudflare Worker or an HF Space |
| `tools/analysis/sessions.py` | Summaries and plots of recorded sessions (with an example in `sample/`) |
| `tools/analysis/usage.py` | Summary, CSV and city map of the daily usage files |
| `js/components.js` | Instrument-physics cards for the column labels |
| `js/render2d.js` | Detector views, spectra, overlays |
| `js/scene3d.js` | Three.js column, beams, electrons, labels, tour |
| `js/explain.js` | Plain-English explanations and instrument readout |
| `js/narration.js` | Narration scripts and audio playback |
| `tools/narrate.mjs` | Generates the narration clips with ElevenLabs |
| `js/registry.js`, `js/session.js` | The technique registry (groups, families, capabilities, modifiers) and session format v2 |
| `js/footprint.js` | Data, dose and compute estimator |
| `js/eels.js` | EELS engine: edges and ELNES, plural scattering, Fourier-ratio deconvolution, background fits |
| `js/compute.js`, `js/compute-worker.js`, `js/kernels.js`, `js/gpu.js` | Compute backends: inline, Web Worker, WebGPU kernels |
| `js/ed3d.js`, `js/zone.js` | 3D ED / MicroED rotation series; zone-axis single-crystal slabs |
| `js/tomo.js`, `js/spa.js`, `js/particles.js` | Tomography, single-particle cryo-EM, the cryo-EM particle models shared with every technique |
| `js/remote.js`, `js/resources.js`, `js/bundle.js`, `tools/connect/`, `tools/hpc/` | Tier 2 (temview-connect), local resources and limits, Tier 3 job bundles and their runner |
| `js/environment.js`, `js/liquid.js`, `js/gas.js`, `js/bias.js`, `js/insitu.js` | In situ: holders and windows, liquid cell, gas cell / ETEM, biasing, time series |
| `js/kinetics.js`, `js/insitu-cal.js`, `js/calibration-published.js`, `tools/calibrate/` | In situ kinetics: documented parameters, the radiolysis network, calibration to published or your own series |
| `js/structure.js`, `js/specview.js`, `js/lattice.js` | Specimen structures in 3D, the structure viewer, lattice finding for uploaded atoms |
| `js/main.js` | State, controls, interaction, render loop |
| `ruska/` | Ruska 1933 exhibit: `optics.js` (lenses, blur budget, brightness, heating), `specimens.js`, `screen.js` (phosphor-screen shader), `scene.js` (3D column), `main.js` (state, panel, missions, plates), `texts.js`, `i18n.js` (English/German), `console.js` (TEM-view Console and keyboard) |
| `scanning/` | Scanning 1938–2002 exhibit: `optics.js` (probe model: brightness, flat-region core and halo, Ronchigram), `specimens.js` (ZnO crystals, U atoms on C, Si [112]), `scene.js` (three schematic columns, the HB501 inverted), `main.js` (state, panel, scan, missions, recordings), `texts.js`, `ui.js`, `test.mjs` |

## License

Software: Copyright © 2026 Roberto dos Reis. All Rights Reserved.

The software, including the firmware, is free for noncommercial use under the [PolyForm Noncommercial License 1.0.0](LICENSE). That covers universities, schools, nonprofit and public museums and science centers, public research organizations, national laboratories, teaching and outreach. Companies and other commercial users need a commercial license from Roberto dos Reis: see [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md).

Documentation, hardware designs and media remain all rights reserved. See [LICENSE](LICENSE).
