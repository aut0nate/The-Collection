"use server";

import { featuredQuery, movePick, orderedPicks } from "@/lib/featured";
import { toolkitNames } from "@/lib/toolkits";
import { SourceError } from "@/lib/product-source";

import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { existingCategory, normaliseTags, tagVocabulary } from "@/lib/tags";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearAdminSession, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { suggestToolMetadata } from "@/lib/tool-ai";
import { readToolFormData } from "@/lib/tool-form";
import { saveLogoUpload } from "@/lib/uploads";
import { normaliseName, splitList } from "@/lib/utils";
import { manualLogo } from "@/lib/auto-logo";
import { ToolStatus } from "@/lib/status";

export async function logoutAction() {
  await clearAdminSession();
  redirect("/admin/login");
}

export async function suggestToolMetadataAction(url: string) {
  await requireAdmin();
  if (!process.env.OPENAI_API_KEY) return { error: "OpenAI is not configured. You can still enter the details manually." };
  try {
    // Only public vocabulary is sent to the provider alongside the submitted URL.
    const vocabulary = {
      where: { tools: { some: { status: ToolStatus.PUBLISHED } } },
      orderBy: { tools: { _count: "desc" as const } },
      select: { name: true }
    };
    const [categories, tags] = await Promise.all([
      prisma.category.findMany({ ...vocabulary, take: 40 }),
      prisma.tag.findMany({
        ...vocabulary, where: { tools: { some: { tool: { status: ToolStatus.PUBLISHED } } } }, take: 80
      })
    ]);
    const suggestion = await suggestToolMetadata(url, categories.map(c => c.name), tags.map(t => t.name));
    return { suggestion };
  } catch (error) {
    if (error instanceof SourceError) return { error: "Couldn’t read enough public product information. Try an HTTPS product page or GitHub repository, or enter the details manually." };
    return { error: "Couldn’t generate reliable suggestions. Check the address, try again or enter the details manually." };
  }
}

async function saveTool(formData: FormData, id?: string) {
  await requireAdmin();
  try {
    const parsed = readToolFormData(formData);
    const requestedKits = [...formData.getAll("toolkits"), formData.get("newKit") ?? ""].map(String);
    if (requestedKits.some(name => name.length > 60)) return { error: "Use up to 60 characters per toolkit name." };
    const upload = await saveLogoUpload(formData.get("logoFile") as File | null);
    await prisma.$transaction(async db => {
      const current = id ? await db.tool.findUniqueOrThrow({ where: { id } }) : null;
      const categories = await db.category.findMany({ select: { name: true } });
      const categoryName = existingCategory(parsed.category, categories.map(c => c.name));
      const category = await db.category.upsert({
        where: { name: categoryName }, update: {},
        create: { name: categoryName, order: categories.length }
      });

      const tags = await db.tag.findMany({
        select: { name: true }, orderBy: [{ tools: { _count: "desc" } }, { name: "asc" }]
      });
      const names = normaliseTags(splitList(parsed.tags), tagVocabulary(tags.map(tag => tag.name)));
      const data = {
        name: normaliseName(parsed.name),
        featured: formData.has("featured"),
        featuredPosition: formData.has("featured") ? current?.featuredPosition : null,
        url: parsed.url,
        description: parsed.description,
        logoUrl: manualLogo(upload, parsed.logoUrl, current?.logoUrl, formData.has("removeUpload")),
        status: parsed.status,
        publishedAt: parsed.status === ToolStatus.PUBLISHED ? current?.publishedAt ?? new Date() : null,
        categoryId: category.id
      };
      const tool = current
        ? await db.tool.update({ where: { id: current.id }, data })
        : await db.tool.create({ data });

      const existing = await db.toolKitMembership.findMany({ distinct: ["name"], select: { name: true } });
      const kits = toolkitNames(requestedKits, existing.map(item => item.name));
      await db.toolKitMembership.deleteMany({ where: { toolId: tool.id } });
      if (kits.length) await db.toolKitMembership.createMany({
        data: kits.map(name => ({ toolId: tool.id, name }))
      });

      await db.toolTag.deleteMany({ where: { toolId: tool.id } });
      await db.toolPlatform.deleteMany({ where: { toolId: tool.id } });
      for (const name of names) {
        const tag = await db.tag.upsert({ where: { name }, update: {}, create: { name } });
        await db.toolTag.create({ data: { toolId: tool.id, tagId: tag.id } });
      }
      await db.toolPlatform.createMany({
        data: [...new Set(parsed.platforms)].map(platform => ({ toolId: tool.id, platform }))
      });
    });
  } catch (error) {
    if (error instanceof ZodError) return { error: error.issues[0].message };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "There’s already a tool with this URL. Edit its existing entry instead." };
    }
    if (error instanceof Error && error.message.startsWith("Logo uploads")) return { error: error.message };
    return { error: "Couldn’t save the tool. Check the details and try again." };
  }
  revalidatePath("/");
  revalidatePath("/admin/tools");
  redirect("/admin/tools");
}

export async function createToolAction(_: { error?: string }, formData: FormData) {
  return saveTool(formData);
}

export async function updateToolAction(id: string, _: { error?: string }, formData: FormData) {
  return saveTool(formData, id);
}

export async function deleteToolAction(id: string) {
  await requireAdmin();
  await prisma.tool.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/admin/tools");
}

export async function publishToolAction(id: string) {
  await requireAdmin();
  await prisma.tool.update({
    where: { id },
    data: {
      status: ToolStatus.PUBLISHED,
      publishedAt: new Date()
    }
  });
  revalidatePath("/");
  revalidatePath("/admin/tools");
}

export async function unpublishToolAction(id: string) {
  await requireAdmin();
  await prisma.tool.update({
    where: { id },
    data: {
      status: ToolStatus.DRAFT,
      publishedAt: null
    }
  });
  revalidatePath("/");
  revalidatePath("/admin/tools");
}

export async function moveFeaturedAction(id: string, direction: "up" | "down") {
  await requireAdmin();
  await prisma.$transaction(async db => {
    const picks = orderedPicks(await db.tool.findMany(featuredQuery));
    const next = movePick(picks, id, direction);
    if (!next) return;
    for (const [position, tool] of next.entries()) {
      if (tool.featuredPosition !== position) {
        await db.tool.update({ where: { id: tool.id }, data: { featuredPosition: position } });
      }
    }
  });
  revalidatePath("/");
  revalidatePath("/admin/tools");
}
