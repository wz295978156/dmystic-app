# Deploy JoyRally to Vercel + Supabase

## 1. Supabase

1. Create a project at https://supabase.com
2. Project Settings -> API Keys: copy Project URL and **anon / publishable** key (not `sb_secret` / service_role)
3. SQL Editor: run in order:
   - `supabase/migrations/001_init.sql`
   - `supabase/migrations/002_admin.sql`
4. Authentication -> Providers: enable Email
5. Authentication -> Users: create an admin user (email + password)
6. SQL Editor: grant admin access:

```sql
insert into public.admin_users (user_id, email)
select id, email from auth.users
where email = 'YOUR_ADMIN_EMAIL@example.com'
on conflict (user_id) do update set email = excluded.email;
```

7. Auth -> URL Configuration (after Vercel deploy):
   - Site URL = your production URL
   - Redirect URLs = `https://YOUR_DOMAIN/**`

## 2. Local env

```bash
cp .env.example .env
# edit .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

- Home: http://localhost:5173/
- Admin: http://localhost:5173/admin.html

## 3. GitHub + Vercel

1. Push to GitHub
2. Import repo on Vercel (Framework Vite, output `dist`)
3. Env vars (Production + Preview):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Redeploy after changing env vars

## 4. Test checklist

- Home CTA -> email modal writes `leads` + `quiz_sessions`
- `/admin.html` login with admin user -> see tables, refresh, delete

## Notes

- Frontend only uses anon/publishable key. Never put service_role / sb_secret in the client.
- Only users listed in `admin_users` can read/delete via the admin UI.