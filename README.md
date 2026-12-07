# Our Little World — refreshed UI build

A mobile-first relationship website prototype with a continuous animated burgundy background, US loader mark, entry gate, intro, relationship counter, story, memories, letters, diary, music area, special dates and a simplified admin dashboard.

## Acode preview
1. Extract the project files.
2. Open `public/index.html` in Acode Preview.
3. Set your own private demo password locally before testing.
4. Open the Admin link in the site header (or `public/admin.html`).

Admin demo content is saved in the same browser's localStorage. It is not uploaded, encrypted, synced to another device, or stored in D1. For the demo music player, direct MP3 URLs can play in-page; YouTube links are saved to the playlist but playback/embedding depends on YouTube permissions and browser policies.

## Cloudflare
The existing Worker, D1 migration and R2 starter files are retained as a backend starting point. The D1 database ID in `wrangler.toml` is a placeholder and must be replaced. Create the D1 database and R2 bucket, apply migrations, provision real admin users, set `ENTRY_PASSWORD` and a strong `SESSION_SECRET` using Wrangler secrets, then implement and test the remaining server-side CRUD/permissions before publishing private content.

## Security and feature status
Demo passwords are visible in client-side code and are only for local visual testing. They are not secure production credentials. Do not deploy the demo login or put real private memories in localStorage. Production requires server-side entry authentication, separate admin accounts and roles, password recovery, secure media access, database-backed content, scheduled events, notifications, backups and full permission checks.

## Navigation and session refinement
- Admin section changes no longer force-scroll the dashboard content; the selected panel switches in place.
- Mobile admin navigation uses horizontal snap scrolling and remains easy to reach.
- Demo entry/admin session uses an eight-hour expiry in the same browser, so View Website and return-to-Admin do not ask for a second login during that session.
- Destructive delete actions ask for confirmation.
- This remains localStorage-based demo authentication, not production security or cross-device sign-in.
