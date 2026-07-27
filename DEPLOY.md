# Deploy JoyRally to Vercel + Supabase

## 1. Supabase

1. Create a project at https://supabase.com
2. Project Settings -> API: copy Project URL and anon public key
3. SQL Editor: paste and run `supabase/migrations/001_init.sql`
4. Auth -> URL Configuration (after Vercel deploy):
   - Site URL = your production URL
   - Redirect URLs = `https://YOUR_DOMAIN/**`

## 2. Local env

```bash
cp .env.example .env
# edit .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

Bottom-right "Supabase test" panel: write a lead / quiz row, then check Table Editor.

## 3. GitHub

```bash
git init
git add .
git commit --trailer "Co-authored-by: Cursor <cursoragent@cursor.com>" -m "chore: vite build, supabase client, vercel ready"
# create empty repo on GitHub, then:
git remote add origin https://github.com/YOUR_USER/dmystic-app.git
git push -u origin main
```

## 4. Vercel

1. https://vercel.com -> Import the GitHub repo
2. Framework: Vite (auto). Build: `npm run build`. Output: `dist`
3. Environment Variables (Production + Preview):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. Open the `*.vercel.app` URL and verify assets + smoke test.

## Notes

- Frontend only uses the anon key. Never put `service_role` in the client.
- `leads` is insert-only for anon (emails not publicly readable).
- Root `assets/` is also copied into `public/assets/` for Vite.