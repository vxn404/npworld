# Our Little World

Private, mobile-first relationship website built with Cloudflare Workers, D1, R2 and static assets.

## Features
- Private entry gate and server-issued eight-hour session cookie
- Server-side admin accounts with PBKDF2 password hashing and session records
- D1-backed memories, letters, diary entries, special dates, songs, hidden messages, scratch cards, bucket-list items and timeline
- R2-backed private image/video uploads (JPEG, PNG, WebP, MP4 and WebM; 25 MB limit)
- Bucket-list completion saved to D1
- Responsive UI, relationship counter, music player and animated scratch cards

## Cloudflare deployment
The repository's Wrangler configuration declares D1 and R2 bindings without account-specific IDs. Cloudflare Workers Builds can automatically provision these resources from the Wrangler configuration.

Use the Workers (not Pages) GitHub deployment flow. Configure the deploy command as `npm run deploy`; the script deploys the Worker and then applies remote D1 migrations.

Runtime secrets must be configured for the Worker:
- `ENTRY_PASSWORD`: private entry-gate password
- `SESSION_SECRET`: long random secret used to sign private entry sessions
- `ADMIN_SETUP_KEY`: one-time key used to create the first admin account

Do not put these values in GitHub or in this repository. Set them as Worker runtime secrets in Cloudflare. After the Worker is deployed and migrations are applied, open `/admin.html`, use the First-time admin setup section with `ADMIN_SETUP_KEY`, and create a username and a strong password. The setup endpoint only works while the users table is empty.

## Local development
1. Install dependencies with `npm install`.
2. Copy `.dev.vars.example` to `.dev.vars` and replace all example values with local-only secrets.
3. Run `npm run dev`.
4. Apply local D1 migrations using Wrangler before testing authenticated API routes.

## Security notes
- `.dev.vars` is ignored by Git and must never be committed.
- The site content API requires the private entry session; all admin content writes require an authenticated admin session.
- Uploaded media is served through the Worker only after private entry authentication.
- Use a unique password and keep the setup key private. Remove or rotate `ADMIN_SETUP_KEY` after creating the first admin.
- This repository contains no real relationship content or production secrets. Add private content only after deployment and account setup.

## Deployment notes

- Cloudflare Worker name: `ourlittleworld`
- D1 database: `our-little-world-db`
- D1 migrations are applied after deployment by the Cloudflare Workers Builds deploy command.
- Media uploads are optional and remain unavailable until an R2 bucket binding is configured.
