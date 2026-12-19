import { ArrowUpRight } from "lucide-react";

export function LoginForm({ error }: { error?: string }) {
  return (
    <div>
      {error && <p className="error-note" role="alert">{error}</p>}
      <a href="/admin/auth/login" className="primary">Sign in <ArrowUpRight /></a>
    </div>
  );
}
