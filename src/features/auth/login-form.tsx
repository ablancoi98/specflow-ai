"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function LoginForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const nextPath = searchParams.get("next") ?? "/dashboard";
    const response = await fetch("/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const result = (await response.json()) as { error?: string };
    const authError = result.error ?? null;
    setPending(false);
    if (authError) {
      setError(authError);
      return;
    }
    window.location.assign(nextPath.startsWith("/") ? nextPath : "/dashboard");
  }
  return (
    <Card className="w-full max-w-md p-8">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">
        SpecFlow AI
      </p>
      <h1 className="mt-3 text-2xl font-bold text-slate-950">Sign in</h1>
      <p className="mt-2 text-sm text-slate-600">Use your workspace credentials to continue.</p>
      <form className="mt-8 space-y-5" onSubmit={submit}>
        <div>
          <label className="text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input
            className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2"
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="text-sm font-medium" htmlFor="password">
            Password
          </label>
          <input
            className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2"
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <Button className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </Card>
  );
}
