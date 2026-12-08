#!/usr/bin/env bash
# Shrink a phone video for the catering site and make its poster frame.
#   scripts/make_video.sh <input video> <name> [max seconds]
# Writes site/public/videos/<name>.mp4 (H.264, long side 1280px, 30fps, AAC, starts playing before it has
# fully downloaded) and site/public/videos/<name>.jpg (the first frame, shown while it loads).
# Cloudflare Pages refuses files over 25 MB; a 30-second clip comes out around 4 to 8 MB.
set -euo pipefail
in="$1"; name="$2"; max="${3:-}"
out="$(dirname "$0")/../site/public/videos"; mkdir -p "$out"
trim=(); [ -n "$max" ] && trim=(-t "$max")
ffmpeg -y -hide_banner -loglevel error -i "$in" "${trim[@]}" \
  -vf "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))',fps=30,format=yuv420p" \
  -c:v libx264 -preset slow -crf 27 -profile:v high -movflags +faststart \
  -c:a aac -b:a 96k -ac 2 "$out/$name.mp4"
ffmpeg -y -hide_banner -loglevel error -ss 0.3 -i "$out/$name.mp4" -frames:v 1 -q:v 4 "$out/$name.jpg"
ls -lh "$out/$name.mp4" "$out/$name.jpg"
