# MultiAI authentication setup

The login UI uses Supabase Auth with cookie-based sessions.

## 1. Create a Supabase project

Create a project in the Supabase Dashboard. Then open **Project Settings → API** (or the Connect dialog) and copy:
- Project URL
- Publishable key (starts with `sb_publishable_`)

## 2. Add environment variables

Add these to your deployment's environment variables (for example, Vercel → Project → Settings → Environment Variables):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Redeploy after saving the variables. Do not use a Supabase secret/service-role key in the browser.

## 3. Configure Google sign-in

1. In Supabase, open **Authentication → Sign In / Providers → Google** and enable Google.
2. Create a Google OAuth client in Google Cloud Console.
3. Add the Supabase callback URL shown by the Google provider settings as an **Authorized redirect URI** in Google Cloud. It has this form:
   `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
4. Paste the Google Client ID and Client Secret into the Supabase Google provider settings and save.

## 4. Configure redirect URLs

In Supabase **Authentication → URL Configuration**:
- Set the Site URL to your deployed MultiAI URL.
- Add the deployed callback URL: `https://YOUR_MULTIAI_DOMAIN/auth/callback`
- For local development, also allow `http://localhost:3000/auth/callback`.

## 5. Email and password

Email/password sign-in is implemented in the app. Keep email confirmation enabled if you want users to verify their email addresses. Configure the confirmation email template and SMTP settings in Supabase if you want reliable production email delivery.

## 6. Test

Open `/login` and test:
- Google sign-in
- Email sign-up, email confirmation, and password sign-in
- Forgot password and password reset

The repository has the UI and auth routes, but no Supabase project is currently connected to this GitHub project. Login stays unavailable until the environment variables and provider settings above are configured.
