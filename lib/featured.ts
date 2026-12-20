import type { Prisma } from "@prisma/client";
import { ToolStatus } from "./status";

export const catalogueOrder: Prisma.ToolOrderByWithRelationInput[] = [
  { publishedAt: "desc" }, { createdAt: "desc" }, { name: "asc" }, { id: "asc" }
];

export const featuredQuery = {
  where: { featured: true, status: ToolStatus.PUBLISHED },
  orderBy: catalogueOrder,
  select: { id: true, name: true, logoUrl: true, featuredPosition: true }
};

// Stable sorting preserves the existing publication order for unranked picks.
export function orderedPicks<T extends { featuredPosition?: number | null }>(items: T[]) {
  return [...items].sort((a, b) =>
    (a.featuredPosition ?? Number.MAX_SAFE_INTEGER) - (b.featuredPosition ?? Number.MAX_SAFE_INTEGER)
  );
}

export function movePick<T extends { id: string }>(items: T[], id: string, direction: string) {
  const index = items.findIndex(item => item.id === id);
  const target = index + (direction === "up" ? -1 : direction === "down" ? 1 : 0);
  if (index < 0 || target === index || !items[target]) return null;
  const next = [...items];
  [next[index], next[target]] = [items[target], items[index]];
  return next;
}
