# Admin user setup

Every sign-up gets a profile with the role **viewer**. Only **admin** accounts can open `/admin` or change content; the database enforces this (Row Level Security), not just the UI.

## Option A: one command (recommended)

1. Put `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (Project Settings → API → service_role). Keep it local; never commit it.
2. Run:

```bash
npm run admin:promote -- you@example.com YourTemporaryPassword123
```

If the account doesn't exist it is created (email confirmed) with that password; if it exists, the password argument is ignored. Either way the account becomes an administrator.

3. Open `/admin/login`, sign in, then change your password under **Profile**.

## Option B: Supabase dashboard

1. **Authentication → Users → Add user** (or invite by email).
2. **SQL Editor**:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

## Adding or removing administrators later

Run the same command for another email, or set their role back with SQL:

```sql
update public.profiles set role = 'viewer' where email = 'former-admin@example.com';
```

Roles cannot be changed from the Admin Studio on purpose: a compromised admin session can't mint more admins.

## Magic links

The login screen also offers "Email me a sign-in link". It works once the redirect URLs from `docs/SETUP.md` step 3 are set.
