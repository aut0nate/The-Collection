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
            <Link href="/admin/tools">Manage Tools</Link>
            <Link href="/">View Collection</Link>
            <form action={logoutAction}>
              <button className="portal-exit"><LogOut /> Sign Out</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="wrap admin">{children}</main>
    </>
  );
}
