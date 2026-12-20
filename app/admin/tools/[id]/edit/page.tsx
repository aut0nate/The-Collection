import { notFound } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { ToolForm } from "@/components/ToolForm";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function EditToolPage({ params }: { params: Params }) {
  await requireAdmin();
  const { id } = await params;

  const [tool, categories, toolkits, tags] = await Promise.all([
    prisma.tool.findUnique({
      where: { id },
      include: {
        category: true,
        tags: { include: { tag: true }, orderBy: { tag: { name: "asc" } } },
        toolkits: true,
        platforms: true
      }
    }),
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

  if (!tool) notFound();

  return (
    <AdminShell>
      <h1 className="mb-5 text-3xl">Edit {tool.name}</h1>
      <ToolForm aiEnabled={Boolean(process.env.OPENAI_API_KEY)} tool={tool} categories={categories} tags={tags} toolkits={toolkits.map(item => item.name)} />
    </AdminShell>
  );
}
