# Level backgrounds

Checked into this folder (`assets/levels/`): four original Vogel bikepark
artworks — `art_skoki_sketch.jpg`, `art_ramp_peaks.jpg`, `art_biker_hill.jpg`,
`art_lake_panorama.jpg` (menu + levels 1, 3, 5). The remaining levels use
photos from the Google Drive folder
[VogelWithBearHug](https://drive.google.com/drive/folders/1MKiWDVcQtkiG--s9WQUmBBYIzeWtc12i)
as level screens, replacing the original Lemmings levels.

Chosen photos (by file name / content judgement):

| Level | Photo file | Drive file ID |
|-------|------------|---------------|
| menu  | `vogel_jesen_2014_20.jpg` | `1aPwNxQmcQTxLrFoHhiBsS2S_-V99VI_E` |
| 1 | `downhill_vogel_03.jpg` | `1lCYd44YjtfwbqOC4a-LtnbmDtvPh9nYH` |
| 2 | `bpv_avg2014_01.jpg` | `1DBJm86YWv1t9fFfzMAcaxnneetS2t-fq` |
| 3 | `vogel_skoki_08.jpg` (jumps) | `1Lw4VOXfUbAGqDkMIXJ9Hx-PiL0Bidf66` |
| 4 | `downhill_vogel_18.jpg` | `1msVICxtEQhKUnabEnNT8172-6cZJBuJ1` |
| 5 | `bpv_avg2014_02.jpg` | `1tkxGUMCLAEvg6TQ-A6GKxs5XlnrrI2Z` |
| 6 | `bikepark_vogel_avg_2014_38.jpg` | `1PLlhLnhgnqDFeOrny_sXda9WLyOhYjCe` |
| 7 | `bpv_avg2014_03.jpg` | `1uKEJLodYZxXh21i1JJUJJmIXTnp3EfPS` |
| 8 | `Test_vogel_47.jpg` | `1Cs2sCPFgTdeP4sSeHBM-DpxJIX7LZ1DJO` |

## How to get them into the game

Run once on any machine with internet access:

```bash
tools/fetch_assets.sh
```

or manually: open the folder link above, download the files, and place them
in `assets/levels/` under the same names. The game runs fine without them
(procedural retro backgrounds are used as fallback) and picks the photos up
automatically once present.

To use different photos, just replace the files in `assets/levels/` (keep
the names) or edit the `PHOTOS` map in `js/levels.js`.
