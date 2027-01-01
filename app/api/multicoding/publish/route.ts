import { NextResponse } from "next/server";
import { createHash } from "node:crypto";

export const runtime = "nodejs";

type Stack = "html" | "node" | "react" | "next" | "python" | "javascript" | "typescript";

export async function POST(req: Request) {
  try {
    const body = await req.json() as {name?:string; files?:Record<string,string>; stack?:Stack; token?:string; teamId?:string};
    const name = body.name?.trim().toLowerCase();
    const files = body.files || {};
    const stack = body.stack || "html";
    const token = body.token?.trim();
    const teamId = body.teamId?.trim();
    if (!name || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(name)) return NextResponse.json({error:"Website name must use lowercase letters, numbers and hyphens (1–63 characters)."}, {status:400});
    if (!token) return NextResponse.json({error:"Vercel access token is required."}, {status:400});
    const entries = Object.entries(files);
    if (!entries.length || entries.length > 80) return NextResponse.json({error:"A project must contain between 1 and 80 files."},{status:400});
    let totalBytes = 0;
    const uploadFiles: {file:string;sha:string;size:number}[] = [];
    const query = teamId ? "?teamId="+encodeURIComponent(teamId) : "";

    for (const [file, content] of entries) {
      if (!file || file.startsWith("/") || file.split("/").some(part => !part || part === "..") || ["node_modules",".git"].some(part=>file.split("/").includes(part)) || /^\.env(?:\.|$)/i.test(file.split("/").pop() || "")) {
        return NextResponse.json({error:"Invalid file path: "+file},{status:400});
      }
      if (typeof content !== "string") return NextResponse.json({error:"Every project file must contain text."},{status:400});
      const bytes = Buffer.from(content,"utf8");
      totalBytes += bytes.length;
      if (totalBytes > 3_000_000) return NextResponse.json({error:"Project exceeds the 3 MB direct deployment limit."},{status:413});
      const digest = createHash("sha1").update(bytes).digest("hex");
      const upload = await fetch("https://api.vercel.com/v2/files"+query,{
        method:"POST",
        headers:{Authorization:"Bearer "+token,"Content-Type":"application/octet-stream","x-now-size":String(bytes.length),"x-vercel-digest":digest},
        body:bytes
      });
      if (!upload.ok) {
        const issue = await upload.json().catch(()=>({}));
        return NextResponse.json({error:issue.error?.message || "Vercel rejected file upload: "+file},{status:upload.status});
      }
      uploadFiles.push({file,sha:digest,size:bytes.length});
    }

    let projectSettings: Record<string,unknown> = {framework:null};
    if (stack === "react") projectSettings = {framework:"vite",installCommand:"npm install",buildCommand:"npm run build",outputDirectory:"dist",devCommand:"npm run dev"};
    if (stack === "next") projectSettings = {framework:"nextjs",installCommand:"npm install",buildCommand:"npm run build",devCommand:"npm run dev"};
    if (stack === "node") projectSettings = {framework:"express",installCommand:"npm install"};
    if (stack === "python" || stack === "javascript" || stack === "typescript") {
      return NextResponse.json({error:"This project type can run in MultiCoding, but direct Vercel publishing is not configured for script-only projects. Use a web app template (HTML, React, Next.js or Express)."}, {status:400});
    }

    const deploy = await fetch("https://api.vercel.com/v13/deployments"+query,{
      method:"POST",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({name,target:"production",projectSettings,files:uploadFiles})
    });
    const result = await deploy.json();
    if (!deploy.ok) return NextResponse.json({error:result.error?.message || "Vercel could not create the deployment."},{status:deploy.status});
    const url = result.url ? "https://"+String(result.url).replace(/^https?:\/\//,"") : "";
    return NextResponse.json({url,readyState:result.readyState || "QUEUED",ready:result.readyState==="READY"});
  } catch {
    return NextResponse.json({error:"Invalid publish request."},{status:400});
  }
}
