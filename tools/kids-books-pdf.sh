#!/bin/sh
# Print the Zip and Friends books to PDF (US Letter, one book page per sheet) with headless Chrome.
# Run from the repository root while a web server serves it, for example:  python3 -m http.server 8773
#   tools/kids-books-pdf.sh [http://localhost:8773]
set -e
BASE="${1:-http://localhost:8773}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="kids/books/pdf"
mkdir -p "$OUT"
print() {   # print <page> <file name>
  "$CHROME" --headless=new --disable-gpu --no-pdf-header-footer --virtual-time-budget=8000 \
    --print-to-pdf="$OUT/$2.pdf" "$BASE/kids/$1" >/dev/null 2>&1
  echo "$OUT/$2.pdf"
}
print booklet.html        zip-and-friends-1-story
print books/pk.html       zip-and-friends-2-pre-k
print books/k.html        zip-and-friends-3-kindergarten
print books/grade1.html   zip-and-friends-4-grade-1
print books/grade2.html   zip-and-friends-5-grade-2
print books/grade3.html   zip-and-friends-6-grade-3
