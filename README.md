# CrushZone

CrushZone is a Vite + React app using Supabase Authentication, application data,
Realtime, Storage, and Edge Functions. See [Supabase setup and migration](./supabase/README.md)
for database and legacy data migration details.

## Features

- Profiles and profile-photo upload/deletion
- Followers, conversations, messaging, unread/read status, and message attachments
- Stories that expire after 24 hours
- Audio/video calls using WebRTC with Supabase signaling
- Member likes and mutual matches, with real profiles on the Likes You page
- Member-uploaded Shorts stored in private Supabase Storage

Chat attachments, story media, and Shorts use private Supabase Storage buckets.
Profile photos use a public bucket so signed-in members can view them in
discovery and chat.

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Set the Supabase URL and publishable key.
3. Install dependencies and start Vite:

   ```sh
   npm ci
   npm run dev
   ```

Never commit `.env.local`. Do not put a Supabase service-role key, database
password, or Firebase service-account file in a `VITE_` variable.

## Publish with GitHub Pages

The `Deploy to GitHub Pages` workflow builds the app at `/crushzone/` and deploys
the `main` branch.

1. In repository **Settings → Pages**, choose **GitHub Actions** as the build
   and deployment source.
2. Add these Actions variables under **Settings → Secrets and variables →
   Actions → Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Add `https://craigtafadzwa.github.io/crushzone/` to the Supabase
   Authentication URL configuration's allowed redirect URLs.
4. Push to `main` or run the workflow manually.

The Supabase database schema, Storage policies, and Edge Functions are deployed
separately.
