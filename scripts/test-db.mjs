import { execFileSync } from "node:child_process";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const supabaseCommand = path.join(
  process.cwd(),
  "node_modules",
  "supabase",
  "bin",
  process.platform === "win32" ? "supabase.exe" : "supabase",
);

try {
  execFileSync(supabaseCommand, ["db", "reset", "--local", "--yes"], {
    stdio: "inherit",
    env: { ...process.env, SUPABASE_DB_PASSWORD: undefined },
  });
  const status = JSON.parse(
    execFileSync(supabaseCommand, ["status", "-o", "json"], { encoding: "utf8" }),
  );
  const url = status.API_URL;
  const key = status.ANON_KEY;
  const serviceRoleKey = status.SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey || !key)
    throw new Error(
      "Local Supabase status did not provide API_URL, ANON_KEY, and SERVICE_ROLE_KEY.",
    );
  const parsedUrl = new URL(url);
  if (parsedUrl.hostname !== "localhost" && parsedUrl.hostname !== "127.0.0.1")
    throw new Error(
      "Refusing non-local Supabase API endpoint; test:db only supports local services.",
    );
  const emailA = "test-user-a@local.invalid";
  const emailB = "test-user-b@local.invalid";
  const passwordA = "LocalTestA-2026!synthetic";
  const passwordB = "LocalTestB-2026!synthetic";
  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  for (const [email, password] of [
    [emailA, passwordA],
    [emailB, passwordB],
  ]) {
    const existing = await admin.auth.admin.listUsers({ page: 1, perPage: 100 });
    if (existing.error)
      throw new Error(`Local synthetic user lookup failed: ${existing.error.message}`);
    if (!existing.data.users.some((user) => user.email === email)) {
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (created.error)
        throw new Error(`Local synthetic user creation failed: ${created.error.message}`);
    }
  }
  const anonymous = createClient(url, key);
  const publicSignup = await anonymous.auth.signUp({
    email: "public-signup-probe@local.invalid",
    password: "LocalSignupProbe-2026!synthetic",
  });
  if (!publicSignup.error) {
    throw new Error("Public signup unexpectedly succeeded while signup is disabled.");
  }
  const userA = createClient(url, key);
  const userB = createClient(url, key);
  const signedA = await userA.auth.signInWithPassword({ email: emailA, password: passwordA });
  const signedB = await userB.auth.signInWithPassword({ email: emailB, password: passwordB });
  if (signedA.error || !signedA.data.user)
    throw new Error(`User A fixture sign-in failed: ${signedA.error?.message ?? "missing user"}`);
  if (signedB.error || !signedB.data.user)
    throw new Error(`User B fixture sign-in failed: ${signedB.error?.message ?? "missing user"}`);
  if (signedA.data.user.id === signedB.data.user.id)
    throw new Error("Synthetic users must have distinct authenticated IDs.");
  const inserted = await userA
    .from("projects")
    .insert({ name: "Isolation fixture", client_name: "Synthetic", description: "Local test only" })
    .select("id")
    .single();
  if (inserted.error || !inserted.data)
    throw new Error(
      `User A fixture insert failed for authenticated ID ${signedA.data.user.id}: ${inserted.error?.message ?? "unknown error"}`,
    );
  const projectId = inserted.data.id;
  const originalProjectName = "Isolation fixture";
  const [anonRead, bRead, bUpdate, bDelete] = await Promise.all([
    anonymous.from("projects").select("id").eq("id", projectId),
    userB.from("projects").select("id").eq("id", projectId),
    userB.from("projects").update({ name: "tampered" }).eq("id", projectId).select("id"),
    userB.from("projects").delete().eq("id", projectId).select("id"),
  ]);
  const ownerRead = await userA
    .from("projects")
    .select("id, owner_id")
    .eq("id", projectId)
    .single();
  if (ownerRead.error || ownerRead.data?.owner_id !== signedA.data.user.id)
    throw new Error(
      `Ownership assertion failed: expected ${signedA.data.user.id}, got ${ownerRead.data?.owner_id ?? ownerRead.error?.message ?? "no row"}.`,
    );
  const assertIsolated = (label, result) => {
    if (result.error) {
      const expectedRlsDenial = result.error.code === "42501";
      if (!expectedRlsDenial)
        throw new Error(`RLS isolation check failed for ${label}: ${result.error.message}`);
      return;
    }
    if (result.data?.length)
      throw new Error(`RLS isolation assertion failed: ${label} returned or changed user A data.`);
  };
  assertIsolated("anonymous read", anonRead);
  assertIsolated("user B read", bRead);
  assertIsolated("user B update", bUpdate);
  assertIsolated("user B delete", bDelete);
  const intact = await userA.from("projects").select("id, name").eq("id", projectId).single();
  if (intact.error || intact.data?.id !== projectId || intact.data.name !== originalProjectName)
    throw new Error(
      `RLS isolation assertion failed: user A project was modified or deleted (${intact.error?.message ?? intact.data?.name ?? "missing row"}).`,
    );

  const createdSpec = await userA
    .from("specifications")
    .insert({ project_id: projectId, title: "T04 specification fixture" })
    .select("id")
    .single();
  if (createdSpec.error || !createdSpec.data)
    throw new Error(
      `Specification CRUD fixture failed: ${createdSpec.error?.message ?? "missing row"}`,
    );
  const specificationId = createdSpec.data.id;
  const emptySpec = await userA
    .from("specifications")
    .insert({ project_id: projectId, title: "T04 empty completion fixture" })
    .select("id")
    .single();
  if (emptySpec.error || !emptySpec.data)
    throw new Error(
      `Empty specification fixture failed: ${emptySpec.error?.message ?? "missing row"}`,
    );
  const zeroCompletion = await userA
    .from("specifications")
    .update({ status: "completed" })
    .eq("id", emptySpec.data.id)
    .select("id");
  if (!zeroCompletion.error) throw new Error("Completion without criteria unexpectedly succeeded.");
  const removeEmptySpec = await userA.from("specifications").delete().eq("id", emptySpec.data.id);
  if (removeEmptySpec.error)
    throw new Error(`Empty specification cleanup failed: ${removeEmptySpec.error.message}`);
  const criterion = await userA
    .from("acceptance_criteria")
    .insert({ specification_id: specificationId, description: "Synthetic criterion" })
    .select("id")
    .single();
  if (criterion.error || !criterion.data)
    throw new Error(`Criterion CRUD fixture failed: ${criterion.error?.message ?? "missing row"}`);
  const uncheckedCompletion = await userA
    .from("specifications")
    .update({ status: "completed" })
    .eq("id", specificationId)
    .select("id");
  if (!uncheckedCompletion.error)
    throw new Error("Completion with an unchecked criterion unexpectedly succeeded.");
  const unfinishedTask = await userA
    .from("tasks")
    .insert({ specification_id: specificationId, title: "Synthetic unfinished task" })
    .select("id")
    .single();
  if (unfinishedTask.error || !unfinishedTask.data)
    throw new Error(
      `Task invariant fixture failed: ${unfinishedTask.error?.message ?? "missing row"}`,
    );
  const checked = await userA
    .from("acceptance_criteria")
    .update({ is_checked: true })
    .eq("id", criterion.data.id);
  if (checked.error) throw new Error(`Criterion persistence failed: ${checked.error.message}`);
  const unfinishedCompletion = await userA
    .from("specifications")
    .update({ status: "completed" })
    .eq("id", specificationId)
    .select("id");
  if (!unfinishedCompletion.error)
    throw new Error("Completion with unfinished task unexpectedly succeeded.");
  const finished = await userA
    .from("tasks")
    .update({ status: "done" })
    .eq("id", unfinishedTask.data.id);
  if (finished.error) throw new Error(`Task completion fixture failed: ${finished.error.message}`);
  const [raceCompletion, raceChild] = await Promise.all([
    userA
      .from("specifications")
      .update({ status: "completed" })
      .eq("id", specificationId)
      .select("id"),
    userA
      .from("acceptance_criteria")
      .insert({ specification_id: specificationId, description: "Concurrent child" })
      .select("id"),
  ]);
  if (!raceCompletion.error && !raceChild.error)
    throw new Error("Completion/child race allowed both conflicting writes.");
  if (!raceCompletion.error)
    await userA.from("specifications").update({ status: "in_progress" }).eq("id", specificationId);
  if (!raceChild.error)
    await userA.from("acceptance_criteria").delete().eq("id", raceChild.data?.[0]?.id);
  const completed = await userA
    .from("specifications")
    .update({ status: "completed" })
    .eq("id", specificationId)
    .select("id")
    .single();
  if (completed.error || !completed.data)
    throw new Error(`Valid completion failed: ${completed.error?.message ?? "missing row"}`);
  const childByOwner = await userA
    .from("acceptance_criteria")
    .insert({ specification_id: specificationId, description: "Should be rejected" });
  if (!childByOwner.error) throw new Error("Completed-spec child mutation unexpectedly succeeded.");
  const childUpdateByOwner = await userA
    .from("acceptance_criteria")
    .update({ description: "Tampered" })
    .eq("id", criterion.data.id)
    .select("id");
  if (!childUpdateByOwner.error)
    throw new Error("Completed-spec child update unexpectedly succeeded.");
  const childDeleteByOwner = await userA
    .from("acceptance_criteria")
    .delete()
    .eq("id", criterion.data.id)
    .select("id");
  if (!childDeleteByOwner.error)
    throw new Error("Completed-spec child delete unexpectedly succeeded.");
  const specByOtherUser = await userB.from("specifications").select("id").eq("id", specificationId);
  if (!specByOtherUser.error && specByOtherUser.data?.length)
    throw new Error("Cross-user specification read unexpectedly succeeded.");
  const specUpdateByOtherUser = await userB
    .from("specifications")
    .update({ title: "Tampered" })
    .eq("id", specificationId)
    .select("id");
  if (!specUpdateByOtherUser.error && specUpdateByOtherUser.data?.length)
    throw new Error("Cross-user specification update unexpectedly succeeded.");
  const specDeleteByOtherUser = await userB
    .from("specifications")
    .delete()
    .eq("id", specificationId)
    .select("id");
  if (!specDeleteByOtherUser.error && specDeleteByOtherUser.data?.length)
    throw new Error("Cross-user specification delete unexpectedly succeeded.");
  const criterionByOtherUser = await userB
    .from("acceptance_criteria")
    .select("id")
    .eq("id", criterion.data.id);
  if (!criterionByOtherUser.error && criterionByOtherUser.data?.length)
    throw new Error("Cross-user criterion read unexpectedly succeeded.");
  const criterionUpdateByOtherUser = await userB
    .from("acceptance_criteria")
    .update({ description: "Tampered" })
    .eq("id", criterion.data.id)
    .select("id");
  if (!criterionUpdateByOtherUser.error && criterionUpdateByOtherUser.data?.length)
    throw new Error("Cross-user criterion update unexpectedly succeeded.");
  const criterionDeleteByOtherUser = await userB
    .from("acceptance_criteria")
    .delete()
    .eq("id", criterion.data.id)
    .select("id");
  if (!criterionDeleteByOtherUser.error && criterionDeleteByOtherUser.data?.length)
    throw new Error("Cross-user criterion delete unexpectedly succeeded.");
  const [anonSpec, anonCriterion] = await Promise.all([
    anonymous.from("specifications").select("id").eq("id", specificationId),
    anonymous.from("acceptance_criteria").select("id").eq("id", criterion.data.id),
  ]);
  if (
    (!anonSpec.error && anonSpec.data?.length) ||
    (!anonCriterion.error && anonCriterion.data?.length)
  )
    throw new Error("Anonymous specification or criterion read unexpectedly succeeded.");
  const childByOtherUser = await userB
    .from("acceptance_criteria")
    .insert({ specification_id: specificationId, description: "Cross-user bypass" });
  if (!childByOtherUser.error) throw new Error("Cross-user child mutation unexpectedly succeeded.");
  const reopened = await userA
    .from("specifications")
    .update({ status: "in_progress" })
    .eq("id", specificationId)
    .select("id")
    .single();
  if (reopened.error || !reopened.data)
    throw new Error(`Explicit reopen failed: ${reopened.error?.message ?? "missing row"}`);
  const cascadeSpec = await userA
    .from("specifications")
    .insert({ project_id: projectId, title: "T04 completed cascade fixture" })
    .select("id")
    .single();
  if (cascadeSpec.error || !cascadeSpec.data)
    throw new Error(
      `Completed cascade specification fixture failed: ${cascadeSpec.error?.message ?? "missing row"}`,
    );
  const cascadeCriterion = await userA
    .from("acceptance_criteria")
    .insert({
      specification_id: cascadeSpec.data.id,
      description: "Cascade criterion",
      is_checked: true,
    })
    .select("id")
    .single();
  if (cascadeCriterion.error || !cascadeCriterion.data)
    throw new Error(
      `Completed cascade criterion fixture failed: ${cascadeCriterion.error?.message ?? "missing row"}`,
    );
  const cascadeCompletion = await userA
    .from("specifications")
    .update({ status: "completed" })
    .eq("id", cascadeSpec.data.id)
    .select("id")
    .single();
  if (cascadeCompletion.error || !cascadeCompletion.data)
    throw new Error(
      `Completed cascade fixture completion failed: ${cascadeCompletion.error?.message ?? "missing row"}`,
    );
  const directCompletedDelete = await userA
    .from("specifications")
    .delete()
    .eq("id", cascadeSpec.data.id)
    .select("id");
  if (!directCompletedDelete.error)
    throw new Error("Direct completed specification delete unexpectedly succeeded.");
  const cascade = await userA.from("projects").delete().eq("id", projectId).select("id");
  if (cascade.error) throw new Error(`Project cascade failed: ${cascade.error.message}`);
  const orphan = await userA.from("specifications").select("id").eq("id", specificationId);
  if (orphan.error || orphan.data?.length)
    throw new Error("Project cascade left specification data behind.");
  console.log(
    "Local Supabase isolation checks passed: anonymous and user B were denied read/update/delete access to user A project.",
  );
} catch (error) {
  console.error(
    "Local Supabase checks unavailable: the local Supabase command could not complete. Verify Docker Desktop access and run `npx supabase start`; no hosted project was contacted.",
  );
  if (error instanceof Error) console.error(error.message);
  process.exit(error?.status ?? 1);
}
