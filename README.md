# CrushZone

CrushZone is a Vite + React app using Firebase Authentication, Firestore, and
Firebase Storage. Its Shorts feed is served by a Firebase Function.

## Run locally

1. Copy `.env.example` to `.env.local` and add the Firebase web app settings.
2. Install dependencies and start the development server:

   ```sh
   npm ci
   npm run dev
   ```

Never commit `.env.local`; it is ignored by Git.

## Publish with GitHub Pages

The `Deploy to GitHub Pages` workflow builds the app at `/meta/` and deploys
the `main` branch.

1. In the repository's **Settings → Pages**, choose **GitHub Actions** as the
   build and deployment source.
2. Add these repository Actions variables under **Settings → Secrets and
   variables → Actions → Variables**:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
3. Add `craigtafadzwa.github.io` to the authorized domains in Firebase
   Authentication.
4. Push to `main`. The site will be available at
   `https://craigtafadzwa.github.io/meta/`.

Firebase Functions, Firestore rules, and Storage rules are deployed separately
with the Firebase CLI. See [functions/README.md](./functions/README.md) for the
Shorts database and function setup.
