import type { Prisma } from "@prisma/client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { featuredQuery, orderedPicks } from "@/lib/featured";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { LiveSearchInput } from "@/components/LiveSearchInput";
import { StatusBadge } from "@/components/StatusBadge";
import { ToolLogo } from "@/components/ToolLogo";
import { moveFeaturedAction, deleteToolAction, publishToolAction, unpublishToolAction } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { platformLabel } from "@/lib/platforms";
import { ToolStatus } from "@/lib/status";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function asString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function ToolsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();

  const params = await searchParams;
  const query = asString(params.q).trim();

  const where: Prisma.ToolWhereInput = query
    ? {
        OR: [
          { name: { contains: query } },
          { url: { contains: query } },
          { description: { contains: query } },
          { status: { contains: query.toUpperCase() } },
          { category: { name: { contains: query } } },
          { tags: { some: { tag: { name: { contains: query } } } } },
          { platforms: { some: { platform: { contains: query } } } }
        ]
      }
    : {};

  const [tools, totalCount, picks] = await Promise.all([
    prisma.tool.findMany({
      where,
      include: {
        category: true,
        tags: { include: { tag: true }, orderBy: { tag: { name: "asc" } } },
        platforms: true
      },
      orderBy: [{ updatedAt: "desc" }]
    }),
    prisma.tool.count(),
    prisma.tool.findMany(featuredQuery)
  ]);


  return (
    <AdminShell>
      <div className="admin-title">
        <h1>Manage tools <span className="counter">{tools.length} of {totalCount}</span></h1>
        <Link href="/admin/tools/new" className="primary">Add tool</Link>
      </div>
      {picks.length > 0 && (
        <section className="managed mt-5 p-4" aria-labelledby="pick-order">
          <h2 id="pick-order" className="text-xl">Featured order ({picks.length})</h2>
          <p className="my-2 text-sm text-[var(--muted)]">Published tools appear in this order on the homepage. Each move saves automatically.</p>
          <ol aria-live="polite">
            {orderedPicks(picks).map((pick, index) => (
              <li key={pick.id} className="flex items-center gap-2 sm:gap-3 border-t border-[var(--border)] py-2">
                <span className="counter">{index + 1}</span>
                <ToolLogo toolId={pick.id} name={pick.name} logoUrl={pick.logoUrl} />
                <span className="min-w-0 flex-1 break-words">{pick.name}</span>
                <div className="admin-actions">
                  <form action={moveFeaturedAction.bind(null, pick.id, "up")}>
                    <button disabled={index === 0} aria-label={`Move ${pick.name} up`}><ArrowUp aria-hidden="true" /></button>
                  </form>
                  <form action={moveFeaturedAction.bind(null, pick.id, "down")}>
                    <button disabled={index === picks.length - 1} aria-label={`Move ${pick.name} down`}><ArrowDown aria-hidden="true" /></button>
                  </form>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
      <form action="/admin/tools" className="admin-actions admin-search">
        <LiveSearchInput defaultValue={query} label="Search management tools"
          placeholder="Search tools, tags, status or URL" className="admin-input" />
        <button>Search</button>
        {query && <Link href="/admin/tools">Clear</Link>}
      </form>

      <div className="managed">
        {tools.map(tool => (
          <article key={tool.id}>
            <ToolLogo toolId={tool.status === ToolStatus.PUBLISHED ? tool.id : undefined} name={tool.name} logoUrl={tool.logoUrl} />
            <div className="managed-info">
              <h2>{tool.name} <StatusBadge status={tool.status} />{tool.featured && " · Featured"}</h2>
              <p>{tool.description}</p>
              <span>{[tool.category.name, ...tool.tags.map(({ tag }) => tag.name)].join(" · ")}</span>
              <span>{tool.platforms.map(item => platformLabel(item.platform)).join(" · ")}</span>
            </div>
            <div className="admin-actions">
              <a href={tool.url} target="_blank" rel="noreferrer">Open</a>
              <Link href={`/admin/tools/${tool.id}/edit`}>Edit</Link>
              {tool.status === ToolStatus.PUBLISHED ? (
                <form action={unpublishToolAction.bind(null, tool.id)}><button>Unpublish</button></form>
              ) : (
                <form action={publishToolAction.bind(null, tool.id)}><button>Publish</button></form>
              )}
              <form action={deleteToolAction.bind(null, tool.id)}><button className="danger">Delete</button></form>
            </div>
          </article>
        ))}
        {!tools.length && <div className="empty"><h2>{query ? "No matching tools" : "No tools yet"}</h2></div>}
      </div>
    </AdminShell>
  );
}
