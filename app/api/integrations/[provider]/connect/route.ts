import { NextResponse } from "next/server";
import { currentUser, createOAuthState, type IntegrationProvider } from "@/lib/integrations/server";

export async function GET(request: Request, context: { params: Promise<{ provider: string }> }) {
  const { provider } = await context.params;
  if (provider !== "google" && provider !== "github") return NextResponse.json({ error: "Unsupported provider." }, { status: 404 });
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL("/login?next=%2F", request.url));
  const origin = new URL(request.url).origin;
  const state = createOAuthState(user.id, provider as IntegrationProvider);
  const response = provider === "google"
    ? new URL("https://accounts.google.com/o/oauth2/v2/auth")
    : new URL("https://github.com/login/oauth/authorize");
  if (provider === "google") {
    if (!process.env.GOOGLE_CLIENT_ID) return NextResponse.json({ error: "GOOGLE_CLIENT_ID is not configured." }, { status: 503 });
    response.search = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: origin + "/api/integrations/google/callback",
      response_type: "code",
      scope: "openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/contacts.readonly",
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state
    }).toString();
  } else {
    if (!process.env.GITHUB_CLIENT_ID) return NextResponse.json({ error: "GITHUB_CLIENT_ID is not configured." }, { status: 503 });
    response.search = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID,
      redirect_uri: origin + "/api/integrations/github/callback",
      scope: "read:user public_repo",
      state
    }).toString();
  }
  const res = NextResponse.redirect(response);
  res.cookies.set("multiai_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
