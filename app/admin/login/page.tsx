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
    <main className="sign-page access-page">
      <ThemeToggle />
      <div className="access-card">
        <div className="access-copy">
          <Brand />
          <h1 className="welcome">Welcome Back</h1>
          <p className="access-intro">Sign in to manage your collection.</p>
          <LoginForm error={error} />
          <Link href="/" className="back"><ArrowLeft /> Back to the Collection</Link>
        </div>
      </div>
    </main>
  );
}
