"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { notify, type MutationResult } from "./notifications";

type Action = (data: FormData) => Promise<MutationResult | void>;
export function MutationForm({
  action,
  children,
  className,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const [result, dispatch, pending] = useActionState(
    async (_: MutationResult | null, data: FormData) => (await action(data)) ?? null,
    null,
  );
  useEffect(() => {
    if (!result) return;
    notify(result);
    if (result.ok) router.refresh();
  }, [result, router]);
  return (
    <form action={dispatch} className={className} aria-busy={pending}>
      {children}
      {result && !result.ok && (
        <p role="alert" className="text-sm text-red-700">
          {result.message}
        </p>
      )}
    </form>
  );
}
