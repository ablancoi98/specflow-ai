import type { ProjectInput } from "./schemas";
import { MutationForm } from "@/components/mutation-form";
import type { MutationResult } from "@/components/notifications";

type Props = {
  action: (data: FormData) => Promise<MutationResult | void>;
  project?: Partial<ProjectInput> & { id?: string };
  submitLabel: string;
};

export function ProjectForm({ action, project, submitLabel }: Props) {
  return (
    <MutationForm
      action={action}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      {project?.id && <input type="hidden" name="id" value={project.id} />}
      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium">
          Project name
        </label>
        <input
          id="name"
          name="name"
          required
          maxLength={160}
          defaultValue={project?.name}
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        />
      </div>
      <div>
        <label htmlFor="client_name" className="mb-1 block text-sm font-medium">
          Client name
        </label>
        <input
          id="client_name"
          name="client_name"
          required
          maxLength={160}
          defaultValue={project?.clientName}
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        />
      </div>
      <div>
        <label htmlFor="description" className="mb-1 block text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          maxLength={5000}
          rows={4}
          defaultValue={project?.description}
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        />
      </div>
      <div>
        <label htmlFor="status" className="mb-1 block text-sm font-medium">
          Status
        </label>
        <select
          id="status"
          name="status"
          defaultValue={project?.status ?? "active"}
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        >
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <button
        type="submit"
        className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
      >
        {submitLabel}
      </button>
    </MutationForm>
  );
}
