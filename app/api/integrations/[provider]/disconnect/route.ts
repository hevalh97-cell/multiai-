import { NextResponse } from "next/server";
import { currentUser, removeIntegration, revokeIntegration, type IntegrationProvider } from "@/lib/integrations/server";

export async function POST(_request: Request, context: { params: Promise<{ provider: string }> }) {
  const { provider } = await context.params;
  if (provider !== "google" && provider !== "github") return NextResponse.json({ error: "Unsupported provider." }, { status: 404 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  try {
    await revokeIntegration(user.id, provider as IntegrationProvider);
    await removeIntegration(user.id, provider as IntegrationProvider);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Disconnect failed." }, { status: 500 });
  }
}
