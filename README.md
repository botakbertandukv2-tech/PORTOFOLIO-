# Reno Portfolio v2 — Admin CMS + Request Inbox

Vite + Three.js + Supabase + Vercel Functions + Resend.

## Included
- Interactive 3D public portfolio, Indonesian / English switch.
- `/admin.html` Google OAuth admin sign-in.
- Admin allowlist enforced in Supabase via `is_portfolio_admin()` and RLS.
- Admin dashboard: request inbox, project CRUD, profile editor.
- Supabase Storage uploads for profile and project images.
- Public request form writes through a Vercel serverless endpoint.
- Request email notifications via Resend. If email delivery fails, the request remains saved in the inbox.
- No Supabase service-role key or Resend key is shipped to the browser.

## 1. Create Supabase project
Create a project at https://supabase.com. Open SQL Editor and run all of `supabase/schema.sql`.
IMPORTANT: in the final INSERT, replace `replace-with-your-google-email@gmail.com` with the Google email that will own/administer this site. Do not add an email you do not control.

## 2. Configure Google OAuth
1. In Google Cloud Console, create/select a project.
2. Configure OAuth consent screen and create an OAuth Client ID (Web application).
3. In Supabase → Authentication → Providers → Google, enable Google and enter the Google Client ID and Client Secret.
4. In Supabase → Authentication → URL Configuration, set Site URL to your deployed Vercel URL.
5. Add these Redirect URLs:
   - `http://localhost:5173/admin.html`
   - `https://YOUR-PROJECT.vercel.app/admin.html`
   - Add your custom domain admin URL too, if you use one.
6. In Google OAuth client settings, add Supabase's displayed callback URL (usually `https://YOUR-PROJECT.supabase.co/auth/v1/callback`) as an Authorized redirect URI.
Google OAuth setup requires the actual Google Cloud and Supabase dashboard values; do not put the Google client secret in this repository.

## 3. Environment variables
Copy `.env.example` to `.env.local` for local development, and add the same values in Vercel → Project → Settings → Environment Variables.

Browser-visible (these are designed to be public):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Server-only (never prefix with VITE_):
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `ADMIN_NOTIFICATION_EMAIL`
- `RESEND_FROM_EMAIL`

`SUPABASE_URL` is normally the same project URL as `VITE_SUPABASE_URL`.
Use Supabase's publishable/anon key for `VITE_SUPABASE_ANON_KEY`. Never use the service-role key there.

## 4. Configure email notifications
1. Create a Resend account and verify a domain you control.
2. Create an API key.
3. Set `RESEND_API_KEY`.
4. Set `ADMIN_NOTIFICATION_EMAIL` to the inbox where you want alerts.
5. Set `RESEND_FROM_EMAIL` to a sender address on the verified domain, e.g. `Reno Portfolio <notify@yourdomain.com>`.
The requester's email is set as `reply_to`, so you can reply from your email client. Resend sends the alert; the site does not log in to or read your Gmail account.

## 5. Run locally
Node.js 20.19+ or 22.12+ recommended.

```bash
npm install
cp .env.example .env.local
npm run dev
```
Open the Vite URL. For the `/api/requests` endpoint locally, use Vercel CLI:
```bash
npx vercel dev
```
Then open the local URL printed by Vercel CLI. Configure the same environment variables for the local Vercel environment.

## 6. Deploy to Vercel
1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Framework preset: Vite.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Add all environment variables listed above. Server-only variables must not have the `VITE_` prefix.
7. Redeploy after adding or changing environment variables.
8. Add the deployed `/admin.html` URL to Supabase Auth redirect allowlist.

## 7. First admin login
1. Visit `https://YOUR-DOMAIN/admin.html`.
2. Click Continue with Google and choose the exact email inserted in `admin_users`.
3. If access is denied, check spelling/case of the email in Supabase SQL Editor and confirm Google returned that same email.
4. Never make the admin allowlist editable from the public website.

## 8. Content management
- Profile tab: edit display name, headline, bio, public contact email, and upload avatar.
- Projects tab: create, edit, publish/unpublish, upload cover image, add tags and project URL.
- Request inbox: view sender name/email/message, reply using your email client, mark done/new, or delete.
- Public contact form is labelled “Send a Request”.

## Security notes
- Supabase RLS policies protect admin data and writes.
- Admin access is allowlisted by email in the database; hiding `/admin.html` is not a security control.
- `SUPABASE_SERVICE_ROLE_KEY` is used only by `/api/requests` on the server. Never expose it in frontend env variables or source control.
- The public request endpoint validates fields and includes a honeypot. For a high-traffic public launch, add Cloudflare Turnstile and a persistent rate limiter (e.g. Upstash); in-memory throttling is not reliable on serverless.
- Requests contain personal contact details. Only authorized admins should access them; avoid exporting or sharing the inbox.
- The included dashboard supports one portfolio owner/admin email by default. Add another trusted admin by inserting their email through Supabase SQL Editor.

## Current scope / honest limitations
- Public hero name, headline, bio, avatar, and published project cards load dynamically from Supabase. Static showcase content remains as a fallback if Supabase is not configured or has no published projects.
- Profile and project image uploads are implemented through the admin dashboard and stored in the public-read `portfolio` bucket.
- Gmail notification means an email alert is sent to your chosen inbox through Resend. It does not connect to Gmail APIs or read messages.
- The contact form has a honeypot and server-side validation. Before a large public launch, add Cloudflare Turnstile and a persistent rate limiter.
