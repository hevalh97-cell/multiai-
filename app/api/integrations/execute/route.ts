import { NextResponse } from "next/server";
import { currentUser, executeIntegrationTool, type IntegrationProvider } from "@/lib/integrations/server";

const allowed = {
  google: ["gmail.search", "drive.search", "calendar.list", "contacts.list"],
  github: ["repos.list", "issues.list"]
} as const;

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in to use connected apps." }, { status: 401 });
  try {
    const body = await request.json() as { provider?: string; tool?: string; args?: Record<string, unknown> };
    if ((body.provider !== "google" && body.provider !== "github") || typeof body.tool !== "string") return NextResponse.json({ error: "Invalid integration tool." }, { status: 400 });
    const provider = body.provider as IntegrationProvider;
    if (!(allowed[provider] as readonly string[]).includes(body.tool)) return NextResponse.json({ error: "This action is not enabled." }, { status: 403 });
    const result = await executeIntegrationTool(user.id, provider, body.tool, body.args || {});
    return NextResponse.json({ result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Integration request failed." }, { status: 400 });
  }
}
