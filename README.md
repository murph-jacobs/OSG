# SiteLens V7 · Production recovery

This snapshot preserves the five-minute film and its Flight Studio production workspace. Use a fresh copy for each edit. Original scripts can overwrite outputs.

## Download and restore

Download the [tag ZIP](https://github.com/murph-jacobs/OSG/archive/refs/tags/sitelens-production-v7.zip) and extract it. Alternatively, avoid downloading application history with this shallow checkout.

```sh
git clone --depth 1 --single-branch --branch sitelens-production-v7 https://github.com/murph-jacobs/OSG.git V7-archive
cd V7-archive
python3 restore.py ../V7-working
```

For a ZIP, run the last command from the extracted folder. Use Python 3.10+ and a destination that does not exist yet. Allow 10 GB free for download, extraction and editing. Keep all 95 numbered parts together. The script checks SHA256.txt before extraction, restores three relative links (copies on systems without symlinks) and checks 2,785 regular files against INVENTORY.tsv. Each prefix is a separate tar stream split in numerical order. There is no need to open parts individually.

## Find the right movie

- PM2.3/SiteLens-V7-Review.mp4 is the five-minute review master. Preserve it as the edit reference.
- OSG/public/lp/film.mp4 is the exact published web encode, paired with captions.vtt and poster.webp. Its SHA-256 is d495dac9099fad7d54d6aa8a7e75b18052f842cf0442315f12e51e9536ad2702.
- PM2.3/V7-small.mp4 is the smaller review copy. Both original review ZIPs are included.
- SiteLens-review/reference.mp4 is the corrected V6.1 master. Preserve nitrate and chloride lettering at 12–13.5 seconds.
- PM2.2 contains angles 01–10, capture scripts, graphics, reviews and image sequences. PM2.2/analytical contains angles 11–16, synchronized transects, callouts, PFOS footage and alternate takes.
- PM2.3 contains the final clips, audio sources, mixes, subtitle timing, chapters, card artwork, scripts and review exports. The shots link points to PM2.2/analytical. ref.mp4 links to the corrected master and voice.wav links to the original WAV used during production.

## Rebuild the review master

Use a disposable restored copy on Linux with Bash, FFmpeg (tested with 7.1.5), Python and NumPy. The saved final mix and edit list allow skipping mix.py for a straight remux.

```sh
cd ../V7-working/PM2.3
mv SiteLens-V7-Review.mp4 original.mp4
python3 mix.py
bash mux.sh
cmp original.mp4 SiteLens-V7-Review.mp4
```

The restored mix.py reproduced final.raw, chapters, SiteLens-V7.srt and list exactly. mux.sh produced a byte-identical review master using the saved inputs. Its SHA-256 is 7c397c08159f5bc01c584e16c07983de340463ba22aee391eb3fc2ebbe29c409. FFmpeg builds can differ. Check duration, captions, chapters and audio sync if hashes differ. The web encode is preserved separately.

Use list as the edit decision list. At 01:20 the sequence moves from halos to orbit, the broadside chloride curtain, inspection and comparison cards. At 02:00 the earlier film resumes. The separate PFOS route starts around 04:17. Audio inputs to mix.py are 48 kHz stereo float32 little-endian. Edit narration timing with words.json. Inspect encode.sh before replacing individual segments. It only covers part of the edit.

## Recreate or extend footage

The saved clips and frames avoid a browser dependency for assembly. For fresh captures, use a separate OSG checkout at a12bae26fbbef854f5357fc07bb04a34fc316440 (the pre-V7 application snapshot) next to copies of the production directories. The restored OSG folder contains selected assets only. Install dependencies with npm ci and build with npm run build:pages. Check Playwright availability, /usr/bin/chromium and DejaVu Sans. Serve the built app at http://127.0.0.1:4791/OSG/ and run each capture script from its own folder. Inspect capture.mjs, wide.mjs and analytical/record.mjs first. Some scripts match minified JavaScript and hashed font names. Expect manual adjustments for another build. Full browser recapture and historical web compression were not retested.

The [V6.1 production archive](https://github.com/murph-jacobs/OSG/releases/tag/sitelens-production-v6.1) at b2cfbc8c7acf7ab608cf3acb60bde764547cc61d contains 36 packages for editing the earlier film from its original components. Extract them separately for those edits. V7 already includes the reference, chapter and subtitle inputs needed above.
