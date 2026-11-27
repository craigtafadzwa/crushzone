# Pexels Shorts function

The Shorts feed uses `getPexelsShorts` to keep the Pexels API key out of the
browser bundle. The function requires a signed-in Firebase user and reads the
curated Pexels video IDs from PostgreSQL. Pexels supplies fresh video URLs.

1. Create a hosted PostgreSQL database that Firebase Functions can reach.
   Configure its connection string with TLS enabled.
2. Apply the schema and seed the featured Short:

   ```sh
   psql "$DATABASE_URL" -f functions/migrations/001_create_featured_shorts.sql
   ```

   In PowerShell, use:

   ```powershell
   psql $env:DATABASE_URL -f .\functions\migrations\001_create_featured_shorts.sql
   ```

3. Store the database connection string and Pexels API key as Firebase secrets:

   ```sh
   firebase functions:secrets:set DATABASE_URL
   firebase functions:secrets:set PEXELS_API_KEY
   ```

4. Deploy the function:

   ```sh
   firebase deploy --only functions:getPexelsShorts
   ```

The Firebase project must have Cloud Functions enabled. Firebase may require
the Blaze billing plan to deploy or run functions.
