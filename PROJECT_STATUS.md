# Project status — Our Little World

This archive is the existing dark burgundy, mobile-first prototype. The visual design and current page structure have been preserved.

## Included in this source
- Private entry screen and intro
- Relationship counter (04 August 2026, 01:44 PM, Bangladesh time)
- Story, memories, letters, diary, hidden messages, scratch cards, categorized bucket list, timeline, special dates and music player
- Local demo admin dashboard with add/delete and JSON backup
- Worker, D1 migration and R2 starter configuration

## Important limitations before deployment
- The website and admin demo currently save content in browser `localStorage`; it does not sync between devices.
- The client-side demo password checks are not real security. Do not publish private content using this demo login.
- The Worker has only a partial set of database endpoints; the dashboard is not wired to full D1 CRUD.
- Create the real D1 database and R2 bucket, replace the D1 placeholder in `wrangler.toml`, and set `ENTRY_PASSWORD` and `SESSION_SECRET` as Cloudflare secrets before deploying.
- Create admin users securely in D1 and finish server-side authorization, CRUD, media access and cross-device sync before putting private content online.
- The new Hidden Messages, Scratch Cards, Bucket List and Timeline sections are implemented in the front end and local Admin. They currently use browser `localStorage`, not D1, so data is not shared between devices.

## Restoration fixes in this pass
- Fixed the music player startup error by defining the missing `currentSong()` helper.
- Memory photo/video URLs entered in Admin now render in the Memories section instead of being silently ignored.
- Removed the original local demo credentials from the public source and replaced them with explicit local-only placeholders.
- Kept `.dev.vars` out of the archive; only `.dev.vars.example` with placeholder values is included.
