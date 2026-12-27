#!/usr/bin/env bash
# Renders chosen frames of one composition and stitches them into a single contact sheet,
# so every review round looks at the same thing. Run from the Remotion project folder.
#   scripts/check-frames.sh <Composition> <frame> [frame ...]
#   scripts/check-frames.sh Promo 20 60 120 200 300 400
set -euo pipefail

comp="${1:?Composition id, e.g. Promo}"
shift
[ "$#" -gt 0 ] || { echo "Give at least one frame number." >&2; exit 1; }
command -v ffmpeg >/dev/null || { echo "ffmpeg is needed for the sheet (brew install ffmpeg / apt install ffmpeg)." >&2; exit 1; }

out="out/check-$comp"
rm -rf "$out" && mkdir -p "$out"

# The last valid frame; a frame past it fails with a confusing "no such file".
last=$(npx remotion compositions src/index.ts 2>/dev/null | awk -v c="$comp" '$1==c {print $4-1}')

inputs=()
for f in "$@"; do
  if [ -n "$last" ] && [ "$f" -gt "$last" ]; then
    echo "Frame $f is past the end ($last); using $last." >&2
    f=$last
  fi
  file="$out/$(printf '%05d' "$f").png"
  npx remotion still src/index.ts "$comp" "$file" --frame="$f" --log=error >/dev/null
  inputs+=(-i "$file")
done

n=$#
cols=$(( n < 3 ? n : 3 ))
rows=$(( (n + cols - 1) / cols ))
# Pad to a full grid with the last frame, then stack each row side by side and the rows on top of each other.
while [ $(( ${#inputs[@]} / 2 )) -lt $(( cols * rows )) ]; do inputs+=("${inputs[@]: -2}"); done
graph=""
for ((r = 0; r < rows; r++)); do
  for ((c = 0; c < cols; c++)); do graph+="[$(( r * cols + c ))]"; done
  if [ "$cols" -gt 1 ]; then graph+="hstack=inputs=$cols[r$r];"; else graph+="null[r$r];"; fi
done
for ((r = 0; r < rows; r++)); do graph+="[r$r]"; done
if [ "$rows" -gt 1 ]; then graph+="vstack=inputs=$rows,"; fi
graph+="scale=1920:-1"
ffmpeg -v error -y "${inputs[@]}" -filter_complex "$graph" "$out/sheet.png"
echo "$out/sheet.png"
