import { AdminShell } from "@/components/AdminShell";
import { ToolForm } from "@/components/ToolForm";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewToolPage() {
  await requireAdmin();
  const [categories, toolkits, tags] = await Promise.all([
    prisma.category.findMany({
      include: { _count: { select: { tools: true } } },
      orderBy: [{ tools: { _count: "desc" } }, { name: "asc" }]
    }),
    prisma.toolKitMembership.findMany({ distinct: ["name"], select: { name: true }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({
      include: { _count: { select: { tools: true } } },
      orderBy: [{ tools: { _count: "desc" } }, { name: "asc" }]
    })
  ]);

  return (
    <AdminShell>
      <h1 className="mb-5 text-3xl">Add a tool</h1>
      <ToolForm aiEnabled={Boolean(process.env.OPENAI_API_KEY)} categories={categories} tags={tags} toolkits={toolkits.map(item => item.name)} />
    </AdminShell>
  );
}
