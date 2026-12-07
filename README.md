# Our Little World — existing restored prototype

A mobile-first relationship website prototype with a continuous animated burgundy background, US loader mark, entry gate, intro, relationship counter, story, memories, letters, diary, hidden notes, scratch cards, a bucket list, a timeline, music, special dates and a local admin dashboard.

## Local preview
1. Extract this archive.
2. Open `public/index.html` in Acode Preview.
3. Set your own local preview password in `public/app.js` (`PASS`).
4. Open the Admin link in the site header (or `public/admin.html`).
5. Set your own local preview admin password in the inline script in `public/admin.html`.

The demo admin can add/delete memories, letters, diary notes, special dates and playlist entries. Demo content is saved in the same browser's `localStorage`. It is not uploaded, encrypted, synced to Puthi's device, or stored in D1. Direct MP3 URLs can play in-page; YouTube links can be embedded subject to YouTube permissions and browser policies.

## Cloudflare status
The existing Worker, D1 migration and R2 starter files are retained as a backend starting point. The D1 database ID in `wrangler.toml` is intentionally a placeholder and must be replaced. Create the D1 database and R2 bucket, apply migrations, provision real admin users, set `ENTRY_PASSWORD` and a strong `SESSION_SECRET` using Wrangler secrets, then implement and test the remaining server-side CRUD/permissions before publishing private content.

## Security and feature status
The demo password checks are client-side placeholders and are only for local visual testing. They are not secure production credentials. Do not deploy the demo login or put real private memories in `localStorage`. Production requires server-side entry authentication, separate admin accounts and roles, secure media access, database-backed content, scheduled events, backups and full permission checks.

The current source includes Story, Memories, Letters, Diary, Hidden Messages, Scratch Cards, a categorized Bucket List with saved progress, a Timeline, Special Dates, Music and local Admin editors for these sections. All demo content remains in this browser's `localStorage` and is not synced across devices.

## Navigation and session refinement
- Admin section changes switch the selected panel in place.
- Mobile admin navigation uses horizontal snap scrolling.
- Demo entry/admin session uses an eight-hour expiry in the same browser.
- Destructive delete actions ask for confirmation.
- This remains a `localStorage`-based demo, not production security or cross-device sign-in.
