# Firebase migration utilities

The app's data, Storage, Realtime, and server functions now target Supabase.
Firebase is retained for Authentication, and the old Firebase Functions source
is kept only as migration history. Do not deploy it for the current app.

The one-time Firebase-to-Supabase data and file migration is documented in
[`../supabase/README.md`](../supabase/README.md). It requires local Firebase
service-account credentials and a Supabase service-role key; neither belongs in
the repository or browser app.

After confirming the Supabase cutover, retire any previously deployed Firebase
Functions and Firestore/Storage rules deliberately. The migration script does
not delete Firebase data or deployed services.
