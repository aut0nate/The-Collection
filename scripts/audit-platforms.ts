import { PrismaClient } from "@prisma/client";
import { productSource, platformEvidence } from "../lib/product-source";
import { website } from "../lib/tool-form";

const prisma = new PrismaClient();

// Missing evidence is a prompt to review a label, never grounds to delete it.
async function audit() {
  const tools = await prisma.tool.findMany({
    where: { status: "PUBLISHED" },
    select: { name: true, url: true, platforms: { select: { platform: true } } },
    orderBy: { name: "asc" }
  });
  for (let i = 0; i < tools.length; i += 4) {
    const rows = await Promise.all(tools.slice(i, i + 4).map(async tool => {
      const current = tool.platforms.map(item => item.platform);
      const source = website.safeParse(tool.url).success ? await productSource(tool.url).catch(() => "") : "";
      const evidence = platformEvidence(source);
      const found = Object.keys(evidence);
      return {
        name: tool.name, current, evidence, readable: !!source,
        possibleAdditions: found.filter(p => !current.includes(p)),
        unconfirmed: current.filter(p => !found.includes(p))
      };
    }));
    for (const row of rows) console.log(JSON.stringify(row));
  }
}

audit().finally(() => prisma.$disconnect());
