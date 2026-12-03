"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseProjectId, parseProjectInput } from "./schemas";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createProject(formData: FormData) {
  const { supabase, user } = await requireUser();
  const input = parseProjectInput(formData);
  const { data, error } = await supabase
    .from("projects")
    .insert({
      owner_id: user.id,
      name: input.name,
      client_name: input.clientName,
      description: input.description,
      status: input.status,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("Unable to create project.");
  revalidatePath("/projects");
  redirect(`/projects/${data.id}`);
}

export async function updateProject(formData: FormData) {
  const { supabase } = await requireUser();
  const id = parseProjectId(formData);
  const input = parseProjectInput(formData);
  const { error } = await supabase
    .from("projects")
    .update({
      name: input.name,
      client_name: input.clientName,
      description: input.description,
      status: input.status,
    })
    .eq("id", id);
  if (error) throw new Error("Unable to update project.");
  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  redirect(`/projects/${id}?saved=1`);
}

export async function deleteProject(formData: FormData) {
  const { supabase } = await requireUser();
  const id = parseProjectId(formData);
  if (String(formData.get("confirm_delete")) !== "yes")
    throw new Error("Explicit deletion confirmation is required.");
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw new Error("Unable to delete project.");
  revalidatePath("/projects");
  redirect("/projects?deleted=1");
}
