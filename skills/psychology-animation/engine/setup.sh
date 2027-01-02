#!/bin/bash
# bash setup.sh "my video"    makes a project folder with everything needed to render. Safe to run again: it never replaces a file you changed
set -e
S="$(cd "$(dirname "$0")" && pwd)"; P="${1:-psychology-video}"; bad=0
need(){ command -v "$1" >/dev/null || { echo "MISSING $1. $2"; bad=1; }; }
need node "Install Node 20 or newer from nodejs.org"; need npm "It comes with Node, from nodejs.org"
need ffmpeg "Mac: brew install ffmpeg. Linux: sudo apt install ffmpeg"; need curl "Install curl"
# the free voice runs on Python 3.10 to 3.14
PY=""; for c in python3.13 python3.12 python3.14 python3.11 python3.10 python3; do
  command -v "$c" >/dev/null && "$c" -c 'import sys;sys.exit(not (3,10)<=sys.version_info[:2]<=(3,14))' 2>/dev/null && { PY="$c"; break; }; done
[ -n "$PY" ] || { echo "MISSING Python 3.10 to 3.14. Mac: brew install python@3.13. Others: python.org"; bad=1; }
[ $bad = 0 ] || { echo "Install what is missing, then run this again."; exit 1; }
mkdir -p "$P"
for f in kit.js film.js page.html render.mjs voice.py cut.py audio.py fonts; do [ -e "$P/$f" ] || cp -R "$S/$f" "$P/"; done
[ -f "$P/story.js" ] || cp "$S"/../example/{story.js,script.txt,cast.json} "$P"/
cd "$P"; [ -f package.json ] || echo '{"type":"module","private":true}' > package.json
[ -d node_modules/playwright ] || { echo "Getting the drawing tool..."; PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i playwright@^1.66.1 --silent --no-audit --no-fund; }
[ -x .venv/bin/python ] || "$PY" -m venv .venv
V=.venv/bin/python; get(){ "$V" -m pip install -q --disable-pip-version-check "$@"; }
"$V" -c "import numpy" 2>/dev/null || get numpy
"$V" -c "import kokoro_onnx,soundfile" 2>/dev/null || { echo "Getting the voice program..."; get kokoro-onnx==0.7.0 soundfile; } || echo "The free voice did not install. Put your own recordings in lines/01.mp3, lines/02.mp3 and so on"
"$V" -c "import pocketsphinx" 2>/dev/null || get pocketsphinx || echo "pocketsphinx did not install: words will be timed by their length"
node render.mjs browser || { echo "Getting a small browser to draw with..."; npx playwright install chromium-headless-shell; node render.mjs browser; }
echo "Ready in $PWD"; echo "Next: cd \"$PWD\" and .venv/bin/python voice.py"
