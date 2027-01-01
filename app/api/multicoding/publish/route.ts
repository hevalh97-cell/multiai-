import { NextResponse } from "next/server";
import { createHash } from "node:crypto";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json() as {name?:string; html?:string; token?:string; teamId?:string};
    const name = body.name?.trim().toLowerCase();
    const html = body.html;
    const token = body.token?.trim();
    const teamId = body.teamId?.trim();
    if (!name || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(name)) return NextResponse.json({error:"Website name must use lowercase letters, numbers and hyphens (1–63 characters)."}, {status:400});
    if (!html || html.length > 1_000_000) return NextResponse.json({error:"HTML is empty or larger than 1 MB."}, {status:400});
    if (!token) return NextResponse.json({error:"Vercel access token is required."}, {status:400});

    const bytes = Buffer.from(html, "utf8");
    const digest = createHash("sha1").update(bytes).digest("hex");
    const query = teamId ? "?teamId="+encodeURIComponent(teamId) : "";
    const upload = await fetch("https://api.vercel.com/v2/files"+query, {
      method:"POST",
      headers:{
        Authorization:"Bearer "+token,
        "Content-Type":"application/octet-stream",
        "Content-Length":String(bytes.length),
        "x-vercel-digest":digest
      },
      body:bytes
    });
    if (!upload.ok) {
      const issue = await upload.json().catch(()=>({}));
      return NextResponse.json({error:issue.error?.message || "Vercel rejected the file upload. Check your token and team ID."},{status:upload.status});
    }

    const deploy = await fetch("https://api.vercel.com/v13/deployments"+query, {
      method:"POST",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({
        name,
        target:"production",
        projectSettings:{framework:null},
        files:[{file:"index.html",sha:digest,size:bytes.length}]
      })
    });
    const result = await deploy.json();
    if (!deploy.ok) return NextResponse.json({error:result.error?.message || "Vercel could not create the deployment."},{status:deploy.status});
    const url = result.url ? "https://"+String(result.url).replace(/^https?:\\/\\//,"") : "";
    return NextResponse.json({url,ready:result.readyState==="READY",readyState:result.readyState || "QUEUED"});
  } catch {
    return NextResponse.json({error:"Invalid publish request."},{status:400});
  }
}
