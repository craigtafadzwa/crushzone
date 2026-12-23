# Supabase setup and Firebase data migration

The app uses Firebase Authentication temporarily and authenticates Supabase
requests with the signed-in Firebase ID token. Supabase project ref:
`pvklocgvhrdvlcssgxny`. The Firebase project is `meta-d884c`.

## Configure the project

1. In Supabase **Authentication → Third-Party Auth**, add Firebase and configure
   project ID `meta-d884c`.
2. Apply the schema and Storage policies:

   ```sh
   supabase login
   supabase link --project-ref pvklocgvhrdvlcssgxny
   supabase db push
   ```

3. Copy `.env.example` to `.env.local`. Set the Supabase project URL and the
   browser-safe publishable key (legacy anon key is also accepted). Add the
   Firebase Web App values used by Firebase Authentication.
4. Deploy the Edge Functions:

   ```sh
   supabase functions deploy delete-conversation
   supabase functions deploy cleanup-expired-content
   ```

5. Configure server-side Edge Function secrets in the Supabase dashboard:
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_URL`
   - `CLEANUP_SECRET` — generate a unique random value used only by the cleanup job

   Supabase may provide its URL and service-role key automatically in the Edge
   Function environment. Confirm both are present; never expose the service-role
   key in browser code or a `VITE_` variable.
6. Configure a Supabase Cron job to POST to
   `/functions/v1/cleanup-expired-content` every hour, with
   `Authorization: Bearer <CLEANUP_SECRET>`. Do not use the project anon key for
   this scheduled request.
7. Verify profile discovery, messaging, uploads, calls, member Shorts, and
   scheduled expiry in a test account before publishing. Shorts use the
   `short-videos` private Storage bucket and need no third-party video API key.

The SQL migration enables Realtime on the tables used by the app. It validates
Firebase token issuer, audience, and verified-email status in Row Level Security.

## Migrate existing Firebase app data

The migration keeps Firebase Auth accounts and UIDs in place. It copies profiles,
follows, conversations, messages, stories, call signaling, and referenced files
to Supabase. It does not delete Firebase records or Firebase Storage objects.

1. Apply the schema and create the three Storage buckets first.
2. Pause writes to the old app during the final migration, to prevent changes
   from being missed.
3. Create a Firebase service-account credential file locally with read access to
   Firestore and Storage and permission to update Auth users' `photoURL` values.
   The script syncs migrated profile-photo URLs back to Firebase Auth while
   retaining Firebase as the identity provider. Do not commit the file or share
   it in chat.
4. Install the root and migration dependencies:

   ```sh
   npm ci
   npm ci --prefix functions
   ```

5. Set the following environment variables in a private local PowerShell
   session, using values from your consoles:

   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS = 'C:\secure\firebase-service-account.json'
   $env:FIREBASE_STORAGE_BUCKET = 'your-firebase-storage-bucket'
   $env:SUPABASE_URL = 'https://pvklocgvhrdvlcssgxny.supabase.co'
   $env:SUPABASE_SERVICE_ROLE_KEY = 'your-supabase-service-role-key'
   $env:LEGACY_SHORTS_DATABASE_URL = 'your-legacy-postgres-connection-string'
   node .\functions\migrations\migrate-firebase-to-supabase.mjs
   ```

   The service-role key is for this local migration only. Never paste it into
   chat, commit it, or use it in the browser app.
   `LEGACY_SHORTS_DATABASE_URL` is optional; set it only if the previous
   `featured_shorts` PostgreSQL database has records beyond the seeded Short.
6. Compare source and destination row counts and test the migrated accounts.
   The script is designed to be repeatable and leaves Firebase data untouched.
   Keep Firebase Storage and Firestore available until the migration is
   verified; decommission them only after an intentional cutover.

The one-time migration script is not run automatically by the app or deployment.
It requires local credentials with access to both projects.
