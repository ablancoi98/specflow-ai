"use server";
import { redirect } from "next/navigation";
import type { MutationResult } from "@/components/notifications";
import { createClient } from "@/lib/supabase/server";
import {
  parseCriterion,
  parseCriterionId,
  parseDeletionConfirmation,
  parseProjectId,
  parseSpecificationId,
  parseSpecificationInput,
} from "./schemas";
async function auth() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return supabase;
}
const success = (message: string): MutationResult => ({ ok: true, message });
const failure = (message: string): MutationResult => ({ ok: false, message });
function safeMutationError(message: string) {
  if (message.includes("completed") || message.includes("Reopen"))
    return "Reopen the specification before changing it or its criteria.";
  if (message.includes("criterion") || message.includes("task"))
    return "The specification cannot be completed until its criteria and tasks are finished.";
  return "We could not save that change. Please try again.";
}
function validationFailure(error: unknown): MutationResult {
  return failure(error instanceof Error ? error.message : "Please check the submitted values.");
}
export async function createSpecification(data: FormData): Promise<MutationResult> {
  const supabase = await auth();
  let projectId: string;
  let input;
  try {
    projectId = parseProjectId(data);
    input = parseSpecificationInput(data);
  } catch (error) {
    return validationFailure(error);
  }
  const { error } = await supabase
    .from("specifications")
    .insert({ project_id: projectId, ...input });
  if (error) return failure("Unable to create specification.");
  return success("Specification created.");
}
export async function updateSpecification(data: FormData): Promise<MutationResult> {
  const supabase = await auth();
  let id: string, projectId: string;
  let input;
  try {
    id = parseSpecificationId(data);
    projectId = parseProjectId(data);
    input = parseSpecificationInput(data);
  } catch (error) {
    return validationFailure(error);
  }
  const { error } = await supabase
    .from("specifications")
    .update(input)
    .eq("id", id)
    .eq("project_id", projectId);
  if (error) return failure(safeMutationError(error.message));
  return success("Specification saved.");
}
export async function deleteSpecification(data: FormData): Promise<MutationResult> {
  const supabase = await auth();
  let id: string, projectId: string;
  try {
    id = parseSpecificationId(data);
    projectId = parseProjectId(data);
  } catch (error) {
    return validationFailure(error);
  }
  try {
    parseDeletionConfirmation(data);
  } catch (error) {
    return validationFailure(error);
  }
  const { error } = await supabase
    .from("specifications")
    .delete()
    .eq("id", id)
    .eq("project_id", projectId);
  if (error) return failure(safeMutationError(error.message));
  return success("Specification deleted.");
}
export async function createCriterion(data: FormData): Promise<MutationResult> {
  const supabase = await auth();
  let specificationId: string, description: string;
  try {
    parseProjectId(data);
    specificationId = parseSpecificationId(data);
    description = parseCriterion(data);
  } catch (error) {
    return validationFailure(error);
  }
  const { error } = await supabase
    .from("acceptance_criteria")
    .insert({ specification_id: specificationId, description });
  if (error) return failure(safeMutationError(error.message));
  return success("Criterion added.");
}
export async function toggleCriterion(data: FormData): Promise<MutationResult> {
  const supabase = await auth();
  let id: string;
  try {
    parseProjectId(data);
    id = parseCriterionId(data);
  } catch (error) {
    return validationFailure(error);
  }
  const checked = String(data.get("is_checked")) === "true";
  const { error } = await supabase
    .from("acceptance_criteria")
    .update({ is_checked: checked })
    .eq("id", id);
  if (error) return failure(safeMutationError(error.message));
  return success("Criterion updated.");
}
export async function deleteCriterion(data: FormData): Promise<MutationResult> {
  const supabase = await auth();
  let id: string;
  try {
    parseProjectId(data);
    id = parseCriterionId(data);
  } catch (error) {
    return validationFailure(error);
  }
  const { error } = await supabase.from("acceptance_criteria").delete().eq("id", id);
  if (error) return failure(safeMutationError(error.message));
  return success("Criterion deleted.");
}
