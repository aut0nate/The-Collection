import { readFile } from "node:fs/promises";
import { resolveUploadPath } from "@/lib/uploads";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { ToolStatus } from "@/lib/status";

const formats: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", ico: "image/x-icon"
};

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = /^\d+-[a-f0-9]{16}\.(png|jpg|webp|svg|ico)$/.exec(file);
  if (!match) return new Response(null, { status: 404 });
  const session = await getAdminSession();
  const tool = await prisma.tool.findFirst({
    where: { logoUrl: "/uploads/" + file, ...(!session && { status: ToolStatus.PUBLISHED }) },
    select: { id: true }
  });
  if (!tool) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(resolveUploadPath([file]));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": formats[match[1]],
        "Cache-Control": "private, no-cache",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
