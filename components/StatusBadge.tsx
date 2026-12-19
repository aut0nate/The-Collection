import { ToolStatus } from "@/lib/status";

export function StatusBadge({ status }: { status: string }) {
  const published = status === ToolStatus.PUBLISHED;
  return <span className={published ? "published badge" : "badge"}>{published ? "Published" : "Draft"}</span>;
}
