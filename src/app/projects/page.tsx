import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createProject } from "@/features/projects/actions";
import { ProjectForm } from "@/features/projects/project-form";
import { escapeProjectSearchTerm } from "@/features/projects/schemas";

export const instant = false;

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; deleted?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  let query = supabase
    .from("projects")
    .select("id,name,client_name,description,status,updated_at")
    .order("updated_at", { ascending: false });
  if (params.status === "active" || params.status === "archived")
    query = query.eq("status", params.status);
  if (params.q?.trim()) {
    const q = escapeProjectSearchTerm(params.q.trim());
    query = query.or(`name.ilike."%${q}%",client_name.ilike."%${q}%"`);
  }
  const { data: projects, error } = await query;
  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <nav className="mb-8 flex items-center justify-between">
          <Link href="/dashboard" className="font-semibold text-slate-700">
            SpecFlow AI
          </Link>
          <Link href="/dashboard" className="text-sm text-indigo-600">
            Workspace
          </Link>
        </nav>
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Projects</h1>
          <p className="mt-2 text-slate-600">Manage your client projects and delivery scope.</p>
          {params.deleted === "1" && (
            <p role="status" className="mt-3 rounded-md bg-emerald-50 p-3 text-emerald-800">
              Project deleted successfully.
            </p>
          )}
        </div>
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <section>
            <form
              className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row"
              role="search"
            >
              <label className="sr-only" htmlFor="q">
                Search projects
              </label>
              <input
                id="q"
                name="q"
                defaultValue={params.q}
                placeholder="Search by project or client"
                className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2"
              />
              <select
                name="status"
                defaultValue={params.status ?? ""}
                aria-label="Filter by status"
                className="rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
              <button className="rounded-md bg-slate-900 px-4 py-2 text-white">Apply</button>
            </form>
            {error ? (
              <p role="alert" className="rounded-md bg-red-50 p-4 text-red-700">
                Unable to load projects. Please try again.
              </p>
            ) : projects?.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-400"
                  >
                    <div className="flex justify-between gap-3">
                      <h2 className="font-semibold">{project.name}</h2>
                      <span className="text-xs uppercase text-slate-500">{project.status}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{project.client_name}</p>
                    <p className="mt-3 line-clamp-2 text-sm text-slate-500">
                      {project.description || "No description yet."}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <h2 className="font-semibold">No projects found</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Create your first project to get started.
                </p>
              </div>
            )}
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold">Create project</h2>
            <ProjectForm action={createProject} submitLabel="Create project" />
          </section>
        </div>
      </div>
    </main>
  );
}
