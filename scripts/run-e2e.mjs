import { execFileSync, spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import process from "node:process";
import { getE2EPort } from "./e2e-port.mjs";

const host = "127.0.0.1";
const port = getE2EPort();
const baseUrl = `http://${host}:${port}`;
const node = process.execPath;
const nextCli = "node_modules/next/dist/bin/next";
const playwrightCli = "node_modules/playwright/cli.js";
const supabaseCommand = path.join(
  process.cwd(),
  "node_modules",
  "supabase",
  "bin",
  process.platform === "win32" ? "supabase.exe" : "supabase",
);

function localSupabaseEnvironment() {
  const status = JSON.parse(
    execFileSync(supabaseCommand, ["status", "-o", "json"], { encoding: "utf8" }),
  );

  const url = status.API_URL;
  const publishableKey = status.PUBLISHABLE_KEY || status.ANON_KEY;
  const anonKey = status.ANON_KEY || status.PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error("Local Supabase status did not provide API_URL or a public key.");
  }

  const parsedUrl = new URL(url);

  if (parsedUrl.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(parsedUrl.hostname)) {
    throw new Error("Refusing non-local Supabase API endpoint for E2E.");
  }

  return {
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
  };
}

function prepareFixtures(env) {
  execFileSync(node, ["scripts/test-db.mjs"], {
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
}

function prepareBuild(env) {
  execFileSync(node, [nextCli, "build"], {
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
}

function start(command, args, env = {}) {
  return spawn(node, [command, ...args], {
    stdio: "inherit",
    env: { ...process.env, ...env, HOSTNAME: host, PORT: port },
    detached: process.platform !== "win32",
  });
}

function waitForPortFree(timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const probe = () => {
      const socket = net.createConnection({ host, port });
      socket.once("connect", () => {
        socket.destroy();
        if (Date.now() >= deadline) reject(new Error(`Port ${port} is still in use`));
        else setTimeout(probe, 100).unref();
      });
      socket.once("error", (error) => {
        socket.destroy();
        if (error.code === "ECONNREFUSED") resolve();
        else if (Date.now() >= deadline) reject(error);
        else setTimeout(probe, 100).unref();
      });
    };
    probe();
  });
}

async function assertPortAvailable() {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    socket.once("connect", () => {
      socket.destroy();
      reject(
        new Error(
          `E2E port ${port} is already in use; refusing to run against an unrelated server.`,
        ),
      );
    });
    socket.once("error", (error) => {
      socket.destroy();
      if (error.code === "ECONNREFUSED") resolve();
      else reject(error);
    });
  });
}

async function stop(child) {
  if (!child || child.exitCode !== null) return;
  const exited = new Promise((resolve) => child.once("exit", resolve));
  if (process.platform === "win32") {
    child.kill();
    await new Promise((resolve) => {
      const killer = spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
        stdio: "ignore",
        windowsHide: true,
      });
      killer.once("error", resolve);
      killer.once("exit", resolve);
    });
  } else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      child.kill("SIGTERM");
    }
    setTimeout(() => {
      if (child.exitCode === null) {
        try {
          process.kill(-child.pid, "SIGKILL");
        } catch {
          child.kill("SIGKILL");
        }
      }
    }, 2000).unref();
  }
  await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 5000))]);
  await waitForPortFree();
}

async function waitForServer(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      await fetch(baseUrl);
      return;
    } catch {
      if (server?.exitCode !== null) {
        throw new Error("Next server exited before becoming ready");
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error(`Timed out waiting for ${baseUrl}`);
}

async function warmRoutes() {
  for (const route of ["/", "/login", "/dashboard"]) {
    const response = await fetch(`${baseUrl}${route}`, { redirect: "manual" });
    if (response.status < 200 || response.status >= 500)
      throw new Error(`Next route warmup failed for ${route}: HTTP ${response.status}`);
    await response.text();
  }
}

let server;
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  await stop(server);
}

function waitForExit(child) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (code) => {
      if (settled) return;
      settled = true;
      resolve(typeof code === "number" ? code : 1);
    };
    child.once("error", () => finish(1));
    child.once("exit", (code, signal) => finish(code ?? (signal ? 1 : 1)));
  });
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await shutdown();
    process.exit(128 + (signal === "SIGINT" ? 2 : 15));
  });
}

let exitCode = 1;
try {
  await assertPortAvailable();
  const supabaseEnvironment = localSupabaseEnvironment();
  prepareFixtures(supabaseEnvironment);
  prepareBuild(supabaseEnvironment);
  server = start(nextCli, ["start", "--hostname", host], supabaseEnvironment);
  await waitForServer();
  await warmRoutes();
  const workerArgs = process.env.E2E_WORKERS ? ["--workers", process.env.E2E_WORKERS] : [];
  const runner = start(playwrightCli, ["test", ...workerArgs]);
  exitCode = await waitForExit(runner);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  exitCode = 1;
} finally {
  await shutdown();
}
process.exitCode = exitCode;
