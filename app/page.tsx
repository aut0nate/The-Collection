import { catalogueOrder } from "@/lib/featured";
import { Directory } from "@/components/Directory";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { platforms } from "@/lib/platforms";
import { ToolStatus } from "@/lib/status";
import { normaliseTags, tagVocabulary } from "@/lib/tags";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [session, published] = await Promise.all([
    getAdminSession(),
    prisma.tool.findMany({
      where: { status: ToolStatus.PUBLISHED },
      select: {
        id: true, name: true, description: true, url: true, logoUrl: true, featured: true, featuredPosition: true,
        toolkits: { select: { name: true } },
        category: { select: { name: true } },
        tags: { select: { tag: { select: { name: true } } }, orderBy: { tag: { name: "asc" } } },
        platforms: { select: { platform: true } }
      },
      orderBy: catalogueOrder
    })
  ]);

  const vocabulary = tagVocabulary(published.flatMap(tool => tool.tags.map(({ tag }) => tag.name)));
  const tools = published.map(tool => ({
    ...tool,
    category: tool.category.name,
    toolkits: tool.toolkits.map(item => item.name),
    tags: normaliseTags(tool.tags.map(({ tag }) => tag.name), vocabulary),
    platforms: platforms.filter(system => tool.platforms.some(item => item.platform === system))
  }));

  return (
    <div className="flex min-h-screen flex-col">
      <Directory tools={tools} isAdmin={Boolean(session)} />
      <footer className="mt-auto border-t border-[var(--border)] py-6 text-center text-sm text-[var(--muted)]">
        © {new Date().getFullYear()} Nathan Darker
      </footer>
    </div>
  );
}
