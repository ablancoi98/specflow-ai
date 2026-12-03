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
