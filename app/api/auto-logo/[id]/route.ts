import { iconSources } from "@/lib/auto-logo";
import { prisma } from "@/lib/db";
import { ToolStatus } from "@/lib/status";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tool = await prisma.tool.findFirst({
    where: { id, status: ToolStatus.PUBLISHED },
    select: { url: true }
  });
  if (!tool) return new Response(null, { status: 404 });

  for (const source of iconSources(tool.url)) {
    try {
      const icon = await fetch(source, { signal: AbortSignal.timeout(4500), next: { revalidate: 86400 } });
      const type = icon.headers.get("content-type")?.split(";")[0];
      if (icon.ok && type && ["image/png", "image/jpeg", "image/webp", "image/x-icon"].includes(type)) {
        return new Response(icon.body, { headers: {
          "Content-Type": type,
          "Cache-Control": "public, max-age=3600",
          "X-Content-Type-Options": "nosniff"
        } });
      }
      await icon.body?.cancel();
    } catch {
      // Try the next source before the card falls back to initials.
    }
  }
  return new Response(null, { status: 404, headers: { "Cache-Control": "private, max-age=300" } });
}
