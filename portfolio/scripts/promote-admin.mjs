// Promotes a Supabase auth user to the `admin` role (creates the user first if needed).
// Usage:  node scripts/promote-admin.mjs you@example.com [temporary-password]
// Requires SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL in .env.local (never ship the service key to the browser).
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
config({ path: ".env.local" }); config();

const [email, password] = process.argv.slice(2);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email) { console.error("Usage: node scripts/promote-admin.mjs you@example.com [temporary-password]"); process.exit(1); }
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first."); process.exit(1); }

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
let userId = null;
for (let page = 1; page <= 20 && !userId; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
  if (error) { console.error(error.message); process.exit(1); }
  userId = data.users.find((u) => (u.email ?? "").toLowerCase() === email.toLowerCase())?.id ?? null;
  if (data.users.length < 200) break;
}
if (!userId) {
  if (!password) { console.error(`No user with email ${email}. Pass a temporary password to create one, or invite them from Supabase → Authentication.`); process.exit(1); }
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) { console.error(error.message); process.exit(1); }
  userId = data.user.id; console.log(`Created user ${email}`);
}
const { error } = await admin.from("profiles").upsert({ id: userId, email, role: "admin" }, { onConflict: "id" });
if (error) { console.error(error.message); process.exit(1); }
console.log(`✓ ${email} is now an administrator. Sign in at /admin/login.`);
