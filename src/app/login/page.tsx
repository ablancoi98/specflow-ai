import { LoginForm } from "@/features/auth/login-form";
import { Suspense } from "react";

export const instant = false;

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <Suspense fallback={<p role="status">Loading sign-in…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
