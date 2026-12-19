import { ThemeToggle } from "@/components/ThemeToggle";
import Link from "next/link";
import { ArrowUpRight, Bookmark, Compass } from "lucide-react";

export function Brand() {
  return <Link href="/" className="brand"><span aria-hidden="true" />The Collection</Link>;
}

type Props = {
  isAdmin: boolean;
  savedView: boolean;
  count: number;
  onSwitch: (saved: boolean) => void;
};

export function PublicHeader({ isAdmin, savedView, count, onSwitch }: Props) {
  return (
    <header className="masthead">
      <div className="wrap">
        <Brand />
        <nav aria-label="Directory">
          <button aria-current={!savedView ? "page" : undefined} onClick={() => onSwitch(false)}>
            <Compass />Explore
          </button>
          <button aria-current={savedView ? "page" : undefined} onClick={() => onSwitch(true)}>
            <Bookmark />Saved{count > 0 && <span className="counter">{count}</span>}
          </button>
        </nav>
        <ThemeToggle />
        <Link href={isAdmin ? "/admin/tools" : "/admin/login"} className="sign-in">
          {isAdmin ? "Manage" : "Sign in"} <ArrowUpRight />
        </Link>
      </div>
    </header>
  );
}
