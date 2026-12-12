#!/usr/bin/env bash
# Downloads the chosen Vogel Bikepark photos from the public Google Drive
# folder "VogelWithBearHug" into assets/levels/ so the game can use them
# as level backgrounds. Requires: curl. No login needed (link-shared).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/levels

FOLDER_URL="https://drive.google.com/drive/folders/1MKiWDVcQtkiG--s9WQUmBBYIzeWtc12i"

fetch() { # fetch <file-id> <output-name>
  local id="$1" out="assets/levels/$2"
  if [ -s "$out" ]; then echo "skip $out (exists)"; return; fi
  echo "fetching $out ..."
  curl -sL "https://drive.google.com/uc?id=${id}&export=download" -o "$out"
  # large files return a virus-scan interstitial; retry with confirm token
  if ! head -c 4 "$out" | grep -q $'\xff\xd8'; then
    local token
    token=$(grep -o 'confirm=[a-zA-Z0-9_-]*' "$out" | head -1 | cut -d= -f2)
    if [ -n "${token:-}" ]; then
      curl -sL "https://drive.google.com/uc?id=${id}&export=download&confirm=${token}" -o "$out"
    fi
  fi
  if ! head -c 4 "$out" | grep -q $'\xff\xd8'; then
    echo "WARNING: $out does not look like a JPEG (check manually)"; rm -f "$out"
  fi
}

# level -> chosen photo (see assets/ASSETS.md)
fetch "1lCYd44YjtfwbqOC4a-LtnbmDtvPh9nYH" "downhill_vogel_03.jpg"
fetch "1DBJm86YWv1t9fFfzMAcaxnneetS2t-fq" "bpv_avg2014_01.jpg"
fetch "1Lw4VOXfUbAGqDkMIXJ9Hx-PiL0Bidf66" "vogel_skoki_08.jpg"
fetch "1msVICxtEQhKUnabEnNT8172-6cZJBuJ1" "downhill_vogel_18.jpg"
fetch "1tkxGUMCLAEvg6TQ-A6GKxs5XlnrrI2Z" "bpv_avg2014_02.jpg"
fetch "1PLlhLnhgnqDFeOrny_sXda9WLyOhYjCe" "bikepark_vogel_avg_2014_38.jpg"
fetch "1uKEJLodYZxXh21i1JJUJJmIXTnp3EfPS" "bpv_avg2014_03.jpg"
fetch "1Cs2sCPFgTdeP4sSeHBM-DpxJIX7LZ1DJO" "Test_vogel_47.jpg"
fetch "1aPwNxQmcQTxLrFoHhiBsS2S_-V99VI_E" "vogel_jesen_2014_20.jpg"

echo "Done. Source folder: $FOLDER_URL"
