import { NextResponse } from "next/server";
import { currentUser, listIntegrations } from "@/lib/integrations/server";

export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ authenticated: false, integrations: [] }, { status: 401 });
    const integrations = await listIntegrations(user.id);
    return NextResponse.json({ authenticated: true, integrations });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load integrations." }, { status: 503 });
  }
}
