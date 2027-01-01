# MultiAI app integrations

MultiAI has real, read-only Google and GitHub OAuth integrations. Other catalogue entries remain marked as coming soon until their provider-specific OAuth/MCP adapters are implemented.

## Required server environment variables

Set these as server-side secrets in the hosting provider (never prefix them with NEXT_PUBLIC_):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server only; never expose to the browser
- `INTEGRATIONS_ENCRYPTION_KEY` — 32 random bytes, base64 encoded
- `INTEGRATION_STATE_SECRET` — long random secret (at least 32 characters)
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`

Generate secrets with `openssl rand -base64 32`. Use a separate value for each secret.

## Supabase database

Run `supabase/migrations/20270101000000_integrations.sql` in the Supabase SQL editor. The table stores encrypted OAuth tokens. Client roles have no table access; only the server service role can read/write it.

## OAuth callback URLs\n\nFor the production deployment, register these exact callback URLs in the provider consoles:\n\n- `https://YOUR-DOMAIN/api/integrations/google/callback`\n- `https://YOUR-DOMAIN/api/integrations/github/callback`\n\nFor local development, use `http://localhost:3000/api/integrations/google/callback` and `http://localhost:3000/api/integrations/github/callback`.\n\n## Google OAuth

1. Create a Google Cloud project and OAuth consent screen.
2. Enable Gmail API, Google Drive API, Google Calendar API and People API.
3. Create an OAuth 2.0 Web application client.
4. Add the deployed URL plus `/api/integrations/google/callback` as an authorized redirect URI.
5. Add the client ID and secret to the hosting environment.
6. Add test users while the consent screen is in testing. Google may require verification for Gmail and other sensitive/restricted scopes before general public use.

Granted scopes are read-only: Gmail search/read, Drive search/read, Calendar event list/read, and Contacts list/read. No messages are sent, edited, or deleted.

## GitHub OAuth

1. Create a GitHub OAuth App under Developer settings.
2. Set the callback URL to the deployed URL plus `/api/integrations/github/callback`.
3. Add its client ID and secret to the hosting environment.
4. This initial integration requests `read:user public_repo` and only reads public repositories. Private repositories and write actions are not enabled.

## Available tools in chat

When the user asks about Gmail/email, Drive/files, calendar/meetings, or GitHub repositories, MultiAI adds matching connected-app data to the model's context. The same read-only actions can be called from `POST /api/integrations/execute`.

## Security notes

- OAuth state is signed and bound to the currently signed-in user.
- Tokens are encrypted with AES-256-GCM before database storage.
- Access tokens are never returned to the browser.
- The API only allows a fixed list of read-only tools.
- Configure a restrictive production URL, HTTPS, OAuth redirect allowlists and Supabase RLS.
- Do not use a service-role key or encryption secret in client-side code.
