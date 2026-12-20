import { ThemeToggle } from "@/components/ThemeToggle";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function Brand() {
  return <Link href="/" className="brand"><span aria-hidden="true" />The Collection</Link>;
}

export function PublicHeader({ isAdmin }: { isAdmin: boolean }) {
  return (
    <header className="masthead">
      <div className="wrap">
        <Brand />
        <ThemeToggle />
        {isAdmin && <Link href="/admin/tools" className="sign-in">Manage <ArrowUpRight /></Link>}
      </div>
    </header>
  );
}
