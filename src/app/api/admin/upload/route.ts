import { NextResponse, type NextRequest } from "next/server";
import { assertAdmin, ForbiddenError } from "@/lib/admin/auth";
import { saveImage, saveModel3d, saveVideo, UploadError } from "@/lib/storage";

export async function POST(req: NextRequest) {
  // Same-origin only (the session cookie is SameSite=Lax, this is a second guard).
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) {
    return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  }
  try {
    await assertAdmin("products");
    const kind = new URL(req.url).searchParams.get("kind");
    const form = await req.formData();
    const files = form.getAll("file").filter((f): f is File => f instanceof File);
    if (files.length === 0) return NextResponse.json({ error: "No file" }, { status: 400 });

    if (kind === "video") {
      if (files.length > 2) return NextResponse.json({ error: "Up to 2 MP4 videos at a time" }, { status: 400 });
      const urls = [];
      for (const f of files) urls.push(await saveVideo(f));
      return NextResponse.json({ urls });
    }

    if (kind === "model3d") {
      if (files.length > 1) return NextResponse.json({ error: "Upload 1 .glb 3D model at a time" }, { status: 400 });
      const url = await saveModel3d(files[0]);
      return NextResponse.json({ urls: [url] });
    }

    const maxImages = kind === "spin" ? 48 : 12;
    if (files.length > maxImages) return NextResponse.json({ error: `Up to ${maxImages} images at a time` }, { status: 400 });
    const urls = [];
    for (const f of files) urls.push(await saveImage(f));
    return NextResponse.json({ urls });
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    if (e instanceof UploadError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
