import { NextResponse, type NextRequest } from "next/server";
import { currentUser, encryptToken, getIntegration, saveIntegration, verifyOAuthState, type IntegrationProvider } from "@/lib/integrations/server";

export async function GET(request: NextRequest, context: { params: Promise<{ provider: string }> }) {
  const { provider } = await context.params;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") || "";
  const user = await currentUser();
  const cookieState = request.cookies.get("multiai_oauth_state")?.value || "";
  const verified = state === cookieState ? verifyOAuthState(state) : null;
  if (!user || !verified || verified.provider !== provider || verified.userId !== user.id || !code) {
    const fail = NextResponse.redirect(new URL("/?integration=failed", url.origin));
    fail.cookies.delete("multiai_oauth_state");
    return fail;
  }
  const response = provider === "google"
    ? await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID || "", client_secret: process.env.GOOGLE_CLIENT_SECRET || "", redirect_uri: url.origin + "/api/integrations/google/callback", grant_type: "authorization_code" }) })
    : await fetch("https://github.com/login/oauth/access_token", { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify({ code, client_id: process.env.GITHUB_CLIENT_ID || "", client_secret: process.env.GITHUB_CLIENT_SECRET || "", redirect_uri: url.origin + "/api/integrations/github/callback" }) });
  const tokens = await response.json();
  if (!response.ok || !tokens.access_token) {
    const fail = NextResponse.redirect(new URL("/?integration=failed", url.origin));
    fail.cookies.delete("multiai_oauth_state");
    return fail;
  }
  let accountEmail: string | null = null;
  let accountName: string | null = null;
  if (provider === "google") {
    const profile = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: "Bearer " + tokens.access_token } }).then(r => r.json());
    accountEmail = profile.email || null; accountName = profile.name || null;
  } else {
    const profile = await fetch("https://api.github.com/user", { headers: { Authorization: "Bearer " + tokens.access_token, Accept: "application/vnd.github+json" } }).then(r => r.json());
    accountEmail = profile.email || null; accountName = profile.login || profile.name || null;
  }
  const scopes = provider === "google"
    ? ["gmail.readonly", "drive.readonly", "calendar.readonly", "contacts.readonly"]
    : String(tokens.scope || "read:user,public_repo").split(",");
  const previous = await getIntegration(user.id, provider as IntegrationProvider);
  await saveIntegration({
    user_id: user.id,
    provider: provider as IntegrationProvider,
    account_email: accountEmail,
    account_name: accountName,
    scopes,
    access_token_enc: encryptToken(tokens.access_token),
    refresh_token_enc: tokens.refresh_token ? encryptToken(tokens.refresh_token) : previous?.refresh_token_enc || null,
    expires_at: tokens.expires_in ? new Date(Date.now() + Number(tokens.expires_in) * 1000).toISOString() : null
  });
  const done = NextResponse.redirect(new URL("/?integration=connected", url.origin));
  done.cookies.delete("multiai_oauth_state");
  return done;
}
