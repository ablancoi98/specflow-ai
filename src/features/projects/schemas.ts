export type ProjectStatus = "active" | "archived";

export type ProjectInput = {
  name: string;
  clientName: string;
  description: string;
  status: ProjectStatus;
};

/** Escapes user input for a quoted PostgREST ilike value and literal LIKE matching. */
export function escapeProjectSearchTerm(value: string): string {
  return value.replace(/[\\"%_]/g, "\\$&");
}

export function parseProjectInput(formData: FormData): ProjectInput {
  const name = String(formData.get("name") ?? "").trim();
  const clientName = String(formData.get("client_name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const status = String(formData.get("status") ?? "active");
  if (!name || name.length > 160)
    throw new Error("Project name is required and must be 160 characters or fewer.");
  if (!clientName || clientName.length > 160)
    throw new Error("Client name is required and must be 160 characters or fewer.");
  if (description.length > 5000) throw new Error("Description must be 5000 characters or fewer.");
  if (status !== "active" && status !== "archived") throw new Error("Invalid project status.");
  return { name, clientName, description, status };
}

export function parseProjectId(formData: FormData): string {
  const id = String(formData.get("id") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid project id.");
  return id;
}
