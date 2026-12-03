import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { deleteProject, updateProject } from "@/features/projects/actions";
import { ProjectForm } from "@/features/projects/project-form";

export const instant = false;

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await connection();
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: project, error } = await supabase
    .from("projects")
    .select("id,name,client_name,description,status")
    .eq("id", id)
    .maybeSingle();
  if (error || !project) notFound();
  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/projects" className="text-sm text-indigo-600">
          ← Back to projects
        </Link>
        <h1 className="mt-6 text-3xl font-bold">{project.name}</h1>
        <p className="mt-2 text-slate-600">Project details and settings</p>
        {query.saved === "1" && (
          <p role="status" className="mt-3 rounded-md bg-emerald-50 p-3 text-emerald-800">
            Project saved successfully.
          </p>
        )}
        <div className="mt-8">
          <ProjectForm
            action={updateProject}
            project={{
              id: project.id,
              name: project.name,
              clientName: project.client_name,
              description: project.description,
              status: project.status,
            }}
            submitLabel="Save changes"
          />
        </div>
        <section className="mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
          <h2 className="font-semibold text-red-900">Delete project</h2>
          <p className="mt-2 text-sm text-red-800">
            This permanently deletes the project and cascades to its specifications, tasks, change
            requests, integrations, and activity history.
          </p>
          <form action={deleteProject} className="mt-4 flex flex-wrap items-center gap-3">
            <input type="hidden" name="id" value={project.id} />
            <label className="flex items-center gap-2 text-sm text-red-900">
              <input type="checkbox" name="confirm_delete" value="yes" required /> I understand this
              cannot be undone.
            </label>
            <button
              type="submit"
              className="rounded-md bg-red-700 px-4 py-2 font-medium text-white"
            >
              Delete project
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
