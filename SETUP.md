# WorkPol backend setup (Supabase) - about 10 minutes

1. Go to https://supabase.com, sign in, click New project. Pick the Frankfurt (eu-central) region, set a strong database password and save it.
2. Open SQL Editor > New query. Paste ALL of db/schema.sql, click Run. Then New query, paste db/seed.sql, click Run (demo jobs).
3. Authentication > Sign In / Providers > Email: switch OFF "Confirm email" for now (Supabase's built-in email sender only allows a few emails per hour, which would block sign-ups). Turn it on later after you add your own SMTP.
4. Project Settings > API: copy the Project URL and the anon / publishable key into src/config.js.
5. Push to GitHub. The GitHub Action ships it to phones automatically.

Verify an agency: Table Editor > agencies > tick `verified` on its row.
Remove demo jobs when real agencies join: SQL Editor > run  delete from public.agencies where owner_id is null;
Feature a job: Table Editor > jobs > tick `featured`.
