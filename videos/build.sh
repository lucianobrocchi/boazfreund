#!/usr/bin/env bash
# Arma un video completo: imagen (60 fps) + música y efectos sincronizados.
#   ./build.sh anselmo      → final/anselmo.mp4
#   ./build.sh mrwhite      → final/mrwhite.mp4
# Con --audio-only reutiliza el render mudo que ya está en out/.
set -euo pipefail
cd "$(dirname "$0")"
name="$1"; shift || true
mkdir -p out final
if [[ "${1:-}" != "--audio-only" ]]; then
  node render.js "$name/index.html" "out/$name-silent.mp4" --fps 60 --workers "${WORKERS:-3}"
fi
node render.js "$name/index.html" --cues "out/$name-cues.json" > /dev/null
python3 audio/synth.py "out/$name-cues.json" "out/$name.wav" --style "$name"
ffmpeg -hide_banner -loglevel error -y -i "out/$name-silent.mp4" -i "out/$name.wav" \
  -map 0:v -map 1:a -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -profile:v high \
  -af loudnorm=I=-14:TP=-1:LRA=11 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart "final/$name.mp4"
ls -lh "final/$name.mp4"
