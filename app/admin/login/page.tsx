import { ThemeToggle } from "@/components/ThemeToggle";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/LoginForm";
import { getAdminSession } from "@/lib/auth";
import { Brand } from "@/components/PublicHeader";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await getAdminSession();
  if (session) redirect("/admin/tools");
  const { error } = await searchParams;
  return (
    <main className="sign-page hero">
      <ThemeToggle />
      <section>
        <Brand />
        <h1>Owner sign-in</h1>
        <p>Manage recommendations, drafts and tags.</p>
        <LoginForm error={error} />
        <Link href="/" className="back"><ArrowLeft /> Back to the collection</Link>
      </section>
    </main>
  );
}
