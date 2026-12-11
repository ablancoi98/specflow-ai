export type SpecificationStatus = "draft" | "in_progress" | "completed";
const uuid = /^[0-9a-f-]{36}$/i;
export function parseSpecificationId(data: FormData) {
  const id = String(data.get("id") ?? "").trim();
  if (!uuid.test(id)) throw new Error("Invalid specification id.");
  return id;
}
export function parseCriterionId(data: FormData) {
  const id = String(data.get("criterion_id") ?? "").trim();
  if (!uuid.test(id)) throw new Error("Invalid criterion id.");
  return id;
}
export function parseDeletionConfirmation(data: FormData) {
  if (String(data.get("confirm_delete") ?? "") !== "yes")
    throw new Error("Explicit deletion confirmation is required.");
}
export function parseProjectId(data: FormData) {
  const id = String(data.get("project_id") ?? "").trim();
  if (!uuid.test(id)) throw new Error("Invalid project id.");
  return id;
}
export function parseSpecificationInput(data: FormData) {
  const title = String(data.get("title") ?? "").trim();
  const description = String(data.get("description") ?? "").trim();
  const status = String(data.get("status") ?? "draft");
  if (!title || title.length > 200)
    throw new Error("Title is required and must be 200 characters or fewer.");
  if (description.length > 5000) throw new Error("Description must be 5000 characters or fewer.");
  if (!["draft", "in_progress", "completed"].includes(status))
    throw new Error("Invalid specification status.");
  return { title, description, status: status as SpecificationStatus };
}
export function parseCriterion(data: FormData) {
  const description = String(data.get("description") ?? "").trim();
  if (!description || description.length > 1000)
    throw new Error("Criterion is required and must be 1000 characters or fewer.");
  return description;
}
