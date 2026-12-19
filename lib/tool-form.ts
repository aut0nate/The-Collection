import { z } from "zod";
import { type Platform, platforms } from "./platforms";
import { ToolStatus, toolStatuses } from "./status";

export const website = z.string().trim().max(2048).url().refine(value => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Use a public HTTP or HTTPS address without credentials.");

export const toolFormSchema = z.object({
  name: z.string().trim().min(1, "Add a name."),
  url: website,
  description: z.string().trim().min(1, "Add a short description.").max(240),
  category: z.string().trim().min(1, "Add a category."),
  tags: z.string().trim().optional().default(""),
  logoUrl: z.union([website, z.literal("")]).optional().default(""),
  status: z.enum(toolStatuses).default(ToolStatus.DRAFT),
  platforms: z
    .array(z.enum(platforms))
    .min(1, "Choose at least one platform.")
});

export function readToolFormData(formData: FormData) {
  return toolFormSchema.parse({
    name: formData.get("name"),
    url: formData.get("url"),
    description: formData.get("description"),
    category: formData.get("category"),
    tags: formData.get("tags"),
    logoUrl: formData.get("logoUrl"),
    status: formData.get("status") === ToolStatus.PUBLISHED ? ToolStatus.PUBLISHED : ToolStatus.DRAFT,
    platforms: formData.getAll("platforms").filter((value): value is Platform =>
      platforms.includes(value as Platform)
    )
  });
}
