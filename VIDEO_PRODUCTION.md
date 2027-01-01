# SiteLens film and audio recovery

Start with the smallest source that meets the editing need. A normal application build needs no production archive. Keep restores outside the application checkout. Never merge an archive branch into main or gh-pages.

## Find the published media

- [Play or download V7](https://murph-jacobs.github.io/OSG/lp/film.mp4). The five-minute website encode lives at `gh-pages:lp/film.mp4`. Its matching [captions](public/lp/captions.vtt) and [poster](public/lp/poster.webp) are on main. For offline playback follow [developer setup](DEVELOPER_SETUP.md).
- The six short website videos on main are [Flight Studio](public/showcase/flight.mp4) with [captions](public/showcase/flight.vtt), [Explore](public/explore/explore.mp4), [building a cross-section](public/explore/build-section.mp4), [Analyze](public/analyze/analysis.mp4), [Figure Studio](public/deliver/figure.mp4) and [Report Studio](public/deliver/report.mp4). Retrieve the PM2.15 versions at source commit `a4ba3fd`. These are finished exports. Use main for the later showcases and the archive for the five-minute film.
- [V7 production release](https://github.com/murph-jacobs/OSG/releases/tag/sitelens-production-v7) · [Recovery guide](https://github.com/murph-jacobs/OSG/blob/sitelens-production-v7/README.md) · [Inventory](https://github.com/murph-jacobs/OSG/blob/sitelens-production-v7/INVENTORY.tsv) · [Download ZIP](https://github.com/murph-jacobs/OSG/archive/refs/tags/sitelens-production-v7.zip). The tagged source contains the production files. They are split into 95 parts. Use the tag even if the GitHub Latest badge points elsewhere.

## Restore V7 for editing

Allow 10 GB free. From a separate working directory use Python 3.10+ and a new destination. If using the ZIP, extract it, enter the extracted folder and run just the Python command.

```sh
git clone --depth 1 --single-branch --branch sitelens-production-v7 https://github.com/murph-jacobs/OSG.git V7-archive
cd V7-archive
git rev-parse HEAD  # d705e6a8a69dfa91bafb16e2655b1269c7511feb
python3 restore.py ../V7-working
```

The restore checks SHA256.txt, restores three relative links or copies and verifies 2,785 files (about 2.24 GB) against INVENTORY.tsv. Stop on a mismatch. Keep the verified archive intact and edit a disposable restore.

| Restored location | Contents |
| --- | --- |
| PM2.3/SiteLens-V7-Review.mp4 | Five-minute review master. V7-small.mp4 and review ZIPs are sharing copies. |
| OSG/public/lp/ | Published film.mp4, captions.vtt and poster.webp. This OSG folder contains selected assets only. |
| PM2.2/ and PM2.2/analytical/ | Angles 01–10 and 11–16, image sequences, review reels and capture scripts. See 09 halos, 07 orbit, 14 broadside curtain, 15 inspection and 16 PFOS. |
| PM2.3/ | Saved clips, cards.mjs, encode.sh, list, chapters, SiteLens-V7.srt, mix.py and mux.sh. The chloride sequence starts at 01:20 and lasts 40 seconds. PFOS is a separate route. |
| PM2.3/ audio | old.raw is the earlier soundtrack, narration.raw the new spoken insert, bed.raw the music bed and final.raw the assembled stereo mix. These inputs use 48 kHz little-endian float32 stereo. Preserve the WAVs, words.json timing and original data files. voice.wav links to music-40s-612fbd6699f9.wav. Check content before assigning a role by filename. |
| SiteLens-review/ | Corrected V6.1 reference.mp4 plus source/sl/chapters6 and source/V6/SiteLens-V6.srt used by mix.py. Preserve the corrected nitrate and chloride lettering at 12–13.5 seconds. |

## Rebuild and check

From V7-archive on Linux with Bash, FFmpeg (tested with 7.1.5), Python and NumPy, use a fresh restore. The scripts overwrite generated outputs. Skip mix.py to reuse the saved final mix, captions, chapters and edit list.

```sh
cd ../V7-working/PM2.3
mv SiteLens-V7-Review.mp4 original.mp4
python3 mix.py
bash mux.sh
cmp original.mp4 SiteLens-V7-Review.mp4
```

At archiving, the restored mix, captions, chapters and list matched exactly. The remux reproduced the master byte for byte. Different encoder versions may change bytes. Check the five-minute duration, voice transitions, music, captions, chapters, card readability and corrected intro visually and by ear before approving a new cut.

- Review master SHA-256 `7c397c08159f5bc01c584e16c07983de340463ba22aee391eb3fc2ebbe29c409`
- Web film SHA-256 `d495dac9099fad7d54d6aa8a7e75b18052f842cf0442315f12e51e9536ad2702`

Fresh browser capture and recreating the web compression were not verified. For recapture see the tagged guide for the pre-V7 app commit `a12bae2`, Playwright, Chromium, port 4791 and build-specific script assumptions. Preserve existing frames. Review a new cut with narration and music before replacing the public film. Archive new versions separately and follow [deployment](DEPLOYMENT.md).

## Earlier scenes and original audio

Use the [V6.1 production release](https://github.com/murph-jacobs/OSG/releases/tag/sitelens-production-v6.1) at `b2cfbc8c7acf7ab608cf3acb60bde764547cc61d` and the [corrected V6.1 master](https://github.com/murph-jacobs/OSG/releases/tag/sitelens-film-v6.1). Read [START-HERE.txt](https://github.com/murph-jacobs/OSG/blob/sitelens-production-v6.1/START-HERE.txt), INVENTORY.tsv and SHA256.txt. Verify selected ZIPs and extract into one separate directory preserving paths. The full set has 36 packages and 707 files.

- 01-Production.zip includes sl/v6master.m4a. Start with sl/v6list, sl/v6meta.py, sl/v6sound.py, sl/snd.py and sl/mux6.sh for assembly.
- 02-Music.zip includes the original music WAV, sl/score.m4a and sl/scored.m4a. Voice-*.zip contains narration WAVs. Audio-*.zip and Clip-*.zip hold additional audio and segment material.
- Check V6.1/fix.sh and V6.1/source.png for the lettering correction. Adapt historical /workspace and /tmp/sl paths on copies.
