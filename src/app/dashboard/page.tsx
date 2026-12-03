import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/features/auth/actions";
import Link from "next/link";

export const instant = false;

export default async function DashboardPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-950">Workspace</h1>
          <p className="mt-2 text-slate-600">Signed in as {user.email}</p>
        </div>
        <form action={signOut}>
          <button
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            type="submit"
          >
            Sign out
          </button>
        </form>
      </div>
      <Link
        href="/projects"
        className="mt-10 inline-block rounded-md bg-indigo-600 px-4 py-2 font-medium text-white"
      >
        Projects
      </Link>
    </main>
  );
}
