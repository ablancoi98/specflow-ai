import { execFileSync, spawn } from "node:child_process";
import process from "node:process";
import { getE2EPort } from "./e2e-port.mjs";

const host = "127.0.0.1";
const port = getE2EPort();
const baseUrl = `http://${host}:${port}`;
const node = process.execPath;
const nextCli = "node_modules/next/dist/bin/next";
const playwrightCli = "node_modules/playwright/cli.js";

function prepareFixtures() {
  execFileSync(node, ["scripts/test-db.mjs"], {
    stdio: "inherit",
    env: { ...process.env },
  });
}

function start(command, args) {
  return spawn(node, [command, ...args], {
    stdio: "inherit",
    env: { ...process.env, HOSTNAME: host, PORT: port },
    detached: process.platform !== "win32",
  });
}

function stop(child) {
  if (!child || child.exitCode !== null) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    child.once("exit", finish);
    setTimeout(finish, 5000).unref();
    if (process.platform === "win32") {
      child.kill();
      spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
        stdio: "ignore",
        windowsHide: true,
      }).once("error", finish);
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
  });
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
  prepareFixtures();
  server = start(nextCli, ["dev", "--hostname", host]);
  await waitForServer();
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
