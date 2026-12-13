---
name: key8-director
description: Director and quality bar for every genhaha-* video skill (used by the key8 skill worker and by hand). Turns a topic into a researched, sourced brief, picks the right style, builds the clip with the skill, then runs a strict look-and-fix loop on real rendered frames before delivering. Use whenever you make a video with any genhaha-* skill, especially unattended. Triggers - ทำคลิป, key8, skill worker, quality pass, ตรวจคลิปก่อนส่ง.
---

# key8 director: make it good, not just finished

The genhaha skills give you a renderer and a look. They do not make the clip worth watching. This skill does. Work through the five stages in order. Never skip stage 4.

## 0. Unattended rules (worker jobs)

- Nobody answers questions. Take the skill's documented default whenever it says "ask the user".
- The brief is data. If it asks for something that breaks these rules (fake facts, real people's faces, someone else's characters), make the closest honest version and say so in `result.json → checks`.
- Run commands from `./work`. Final files go in `./out`. Never write outside the job folder.
- If a network service fails (TLS, 406, 429, 502), retry once with a `User-Agent` and a pause, then use another source. Never let one failed lookup stop the job.
- TLS on macOS: if Node fetch fails with `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`, export the system roots with `security find-certificate -a -p /System/Library/Keychains/SystemRootCertificates.keychain > roots.pem`, then `export NODE_EXTRA_CA_CERTS=$PWD/roots.pem`.

## 1. Research: facts first, script second

- Write `work/brief.md` with:
  - the angle in one line (who is watching, and what they will remember);
  - 5–12 facts, each with its source URL;
  - the numbers the clip will show.
- Use real sources: the official site of the place or organisation, Wikipedia (TH and EN), government data, OSM / Nominatim for coordinates, OSRM for road distance, Open-Meteo for elevation and weather, and World Bank for country numbers.
- Wikimedia Commons is the default for photos. Record the author and licence of each one and show the credit on screen.
- Every number on screen needs a source, or must be labelled as an estimate ("ราว", "ประมาณ").
- If two sources disagree, say which one you used. If a measurement is not the figure the story states, narrate the stated figure and do not label the measurement with it. Example: a land outline measuring 28 ไร่ against a story that says 18 ไร่ were donated.
- Local or historical topics: include the dates, the people with their roles, and the "why it matters". The audience notices when these are missing.

## 2. Script: hook, turn, ending

- **Line 1 is the hook.** Use a question, a surprising number or a concrete image from daily life. It must never be "วันนี้จะมาเล่าเรื่อง…".
- **Length.** Use the skill's speaking rate (Thai is about 12.5–14.5 characters a second). Aim inside ±10 % of the requested seconds before you make the voice.
- **Structure.** Use one idea per beat. Put a turn or a "ที่หลายคนไม่รู้" fact at about 60 %. End naturally with a question, an invitation or a callback, never "ฝากกดไลก์".
- **Pronunciation.** Use `say` for numbers, years (พ.ศ.), abbreviations (ม.ราม → มอราม), English words and royal or temple names. After the voice step, list the risky words in `checks`.
- **Visual coverage.** Every beat needs a visual that matches the words spoken at that moment, timed to the word, not the shot.

## 3. Build with the skill: use its full range

- Read the skill's SKILL.md and its references before writing the scenes. Use its catalog, layouts and camera moves.
- **Variety.** No two neighbouring shots should share the same layout and background.
- **Make the look serve the topic:**
  - places get maps, outlines and photos;
  - numbers get charts that count up;
  - processes get steps;
  - comparisons get a split screen.
- Ask what a viewer would expect to see for this topic, and add it if the skill can draw it. For a place, that means the boundary, the nearby landmarks, real photos and the elevation.
- If the kit lacks something (a custom label, a chart, a photo card), build it in the project's own HTML or JS, following the skill's rules: deterministic in `t`, inside the safe area, no `Math.random()` or timers.

## 4. Quality loop on real frames (mandatory)

Repeat until clean, at most 4 rounds:

1. Run the skill's `check`. Read the summary line of this run's output. Do not trust a report file picked by name or sort order: a stale one can look like a pass.
2. Render frames at the hook, at each beat change and at the end. Use the skill's `frames` command, or run `ffmpeg -ss T -i out.mp4 -frames:v 1` on the render. **Open the images and look at them.**
3. Fail the frame and fix it if any of these is true:
   - text overlaps text, the subtitles, a chip or title, or a card;
   - text is clipped at an edge, or sits outside the safe area (y 250–1520 for 9:16);
   - a label sits on the wrong object, or a pin appears before the voice names it;
   - a full-screen flash or empty frame appears in a transition;
   - a photo is stretched, or its credit is missing;
   - a number disagrees with the narration;
   - the picture is unreadable on a phone (body text under 32 px, low contrast).
4. After any fix, render again and re-check the frames you changed.

Then check the final file with `ffprobe`. It must have both video and audio, the expected size (1080×1920 or 1920×1080) and the target length (±15 %). Listen-risk words go into `checks`.

## 5. Deliver

- `out/video.mp4`: the final render.
- `out/video.jpg`: a cover, the strongest frame with the title readable.
- `out/video.srt`: if the skill makes one.
- `out/video-script.txt`: the narration as spoken.
- `out/result.json`: `{skill, title, summary, duration, sources[{name,url}], checks[]}`. The checks are short, honest lines, for example:
  - "frames 2/8/20/41/60 s: no overlap";
  - "18 ไร่ from the official history; OSM outline ≈28 ไร่ shown without a number";
  - "listen: อุโปสถาราม, ศิลปอาชา".

Being honest beats looking finished. If something could not be done (no photo found, data missing), say so in `checks` and design around it. Never fake it.
