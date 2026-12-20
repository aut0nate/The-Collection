import { ArrowRight, Fingerprint } from "lucide-react";

export function LoginForm({ error }: { error?: string }) {
  return (
    <div>
      {error && <p className="error-note" role="alert">{error}</p>}
      <a href="/admin/auth/login" className="primary"><Fingerprint aria-hidden="true" /> Sign In <ArrowRight aria-hidden="true" /></a>
    </div>
  );
}
