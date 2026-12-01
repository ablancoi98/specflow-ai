const DEFAULT_E2E_PORT = 3000;

export function getE2EPort(value = process.env.E2E_PORT) {
  if (value === undefined || value === "") return DEFAULT_E2E_PORT;

  if (!/^\d+$/.test(value)) {
    throw new Error("E2E_PORT must be a numeric port between 1 and 65535");
  }

  const port = Number(value);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new Error("E2E_PORT must be a numeric port between 1 and 65535");
  }
  return port;
}
