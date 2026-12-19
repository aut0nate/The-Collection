import { ThemeToggle } from "@/components/ThemeToggle";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/admin/actions";
import { Brand } from "./PublicHeader";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="admin-head">
        <div className="wrap">
          <Brand />
          <ThemeToggle />
          <nav className="admin-actions">
            <Link href="/admin/tools">Manage tools</Link>
            <Link href="/">View collection</Link>
            <form action={logoutAction}>
              <button><LogOut /> Sign out</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="wrap admin">{children}</main>
    </>
  );
}
