import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { deleteProject, updateProject } from "@/features/projects/actions";
import { ProjectForm } from "@/features/projects/project-form";
import { MutationForm } from "@/components/mutation-form";
import type { MutationResult } from "@/components/notifications";
import {
  createCriterion,
  createSpecification,
  deleteCriterion,
  deleteSpecification,
  toggleCriterion,
  updateSpecification,
} from "@/features/specifications/actions";

export const instant = false;

const mutationAction = (action: (data: FormData) => Promise<MutationResult | void>) => action;

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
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
  const { data: specifications } = await supabase
    .from("specifications")
    .select(
      "id,title,description,status,acceptance_criteria(id,description,is_checked),tasks(id,status)",
    )
    .eq("project_id", id)
    .order("updated_at", { ascending: false });
  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/projects" className="text-sm text-indigo-600">
          ← Back to projects
        </Link>
        <h1 className="mt-6 text-3xl font-bold">{project.name}</h1>
        <p className="mt-2 text-slate-600">Project details and settings</p>
        {query.error && (
          <p role="alert" className="mt-3 rounded-md bg-red-50 p-3 text-red-800">
            {query.error}
          </p>
        )}
        <div className="mt-8">
          <ProjectForm
            action={mutationAction(updateProject)}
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
        <section className="mt-8">
          <h2 className="text-2xl font-bold">Specifications</h2>
          <p className="mt-2 text-sm text-slate-600">
            Define acceptance criteria and complete work only when every criterion is checked and
            every task is done.
          </p>
          <MutationForm
            action={createSpecification}
            className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-white p-5"
          >
            <input type="hidden" name="project_id" value={id} />
            <label className="block text-sm font-medium">
              Title
              <input
                name="title"
                required
                maxLength={200}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Description
              <textarea
                name="description"
                maxLength={5000}
                rows={3}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>
            <button className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white">
              Create specification
            </button>
          </MutationForm>
          <div className="mt-5 space-y-5">
            {specifications?.length ? (
              specifications.map((spec) => {
                const criteria = spec.acceptance_criteria ?? [];
                const tasks = spec.tasks ?? [];
                const checked = criteria.filter((c) => c.is_checked).length;
                const done = tasks.filter((t) => t.status === "done").length;
                return (
                  <article
                    key={spec.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-semibold">{spec.title}</h3>
                        <p className="mt-1 text-sm text-slate-600">
                          {spec.description || "No description yet."}
                        </p>
                      </div>
                      <span className="rounded bg-slate-100 px-2 py-1 text-xs uppercase">
                        {spec.status === "draft"
                          ? "Draft"
                          : spec.status === "in_progress"
                            ? "In progress"
                            : "Completed"}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600">
                      Criteria: {checked}/{criteria.length} checked · Tasks: {done}/{tasks.length}{" "}
                      done
                    </p>
                    <MutationForm
                      action={updateSpecification}
                      className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]"
                    >
                      <input type="hidden" name="id" value={spec.id} />
                      <input type="hidden" name="project_id" value={id} />
                      <input
                        name="title"
                        defaultValue={spec.title}
                        required
                        maxLength={200}
                        aria-label={`Title for ${spec.title}`}
                        className="rounded-md border border-slate-300 px-3 py-2"
                      />
                      <textarea
                        name="description"
                        defaultValue={spec.description}
                        maxLength={5000}
                        aria-label={`Description for ${spec.title}`}
                        className="rounded-md border border-slate-300 px-3 py-2 sm:col-span-3"
                      />
                      <select
                        name="status"
                        defaultValue={spec.status}
                        aria-label={`Status for ${spec.title}`}
                        className="rounded-md border border-slate-300 px-3 py-2"
                      >
                        <option value="draft">Draft</option>
                        <option value="in_progress">In progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      <button className="rounded-md bg-indigo-600 px-3 py-2 text-white">
                        Save
                      </button>
                    </MutationForm>
                    <ul className="mt-4 space-y-2">
                      {criteria.map((criterion) => (
                        <li key={criterion.id} className="flex flex-wrap items-center gap-2">
                          <MutationForm action={toggleCriterion}>
                            <input type="hidden" name="project_id" value={id} />
                            <input type="hidden" name="criterion_id" value={criterion.id} />
                            <input
                              type="hidden"
                              name="is_checked"
                              value={String(!criterion.is_checked)}
                            />
                            <button
                              type="submit"
                              className="text-left underline"
                              aria-label={`${criterion.is_checked ? "Uncheck" : "Check"} criterion`}
                            >
                              {criterion.is_checked ? "☑" : "☐"} {criterion.description}
                            </button>
                          </MutationForm>
                          <MutationForm action={deleteCriterion}>
                            <input type="hidden" name="project_id" value={id} />
                            <input type="hidden" name="criterion_id" value={criterion.id} />
                            <button className="text-sm text-red-700">Delete</button>
                          </MutationForm>
                        </li>
                      ))}
                    </ul>
                    <MutationForm
                      action={createCriterion}
                      className="mt-4 flex flex-col gap-2 sm:flex-row"
                    >
                      <input type="hidden" name="project_id" value={id} />
                      <input type="hidden" name="id" value={spec.id} />
                      <input
                        name="description"
                        required
                        maxLength={1000}
                        placeholder="Add acceptance criterion"
                        aria-label={`New criterion for ${spec.title}`}
                        className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2"
                      />
                      <button className="rounded-md bg-slate-900 px-3 py-2 text-white">
                        Add criterion
                      </button>
                    </MutationForm>
                    <MutationForm
                      action={deleteSpecification}
                      className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4"
                    >
                      <input type="hidden" name="id" value={spec.id} />
                      <input type="hidden" name="project_id" value={id} />
                      <label className="text-sm">
                        <input type="checkbox" name="confirm_delete" value="yes" required /> Confirm
                        delete
                      </label>
                      <button className="text-sm text-red-700">Delete specification</button>
                    </MutationForm>
                  </article>
                );
              })
            ) : (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
                No specifications yet.
              </p>
            )}
          </div>
        </section>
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
