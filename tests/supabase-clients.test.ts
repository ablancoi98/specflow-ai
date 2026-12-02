import { beforeEach, describe, expect, it, vi } from "vitest";

const browserFactory = vi.hoisted(() => vi.fn(() => ({ auth: {} })));
const serverFactory = vi.hoisted(() => vi.fn(() => ({ auth: {} })));
const cookiesFactory = vi.hoisted(() => vi.fn());

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: browserFactory,
  createServerClient: serverFactory,
}));
vi.mock("next/headers", () => ({ cookies: cookiesFactory }));

describe("Supabase client adapters", () => {
  beforeEach(() => {
    vi.resetModules();
    browserFactory.mockClear();
    serverFactory.mockClear();
    cookiesFactory.mockReset();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:55421";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "local-anon-key";
  });

  it("creates a browser client from the public local configuration", async () => {
    const { createClient } = await import("@/lib/supabase/browser");
    const client = createClient();
    expect(client).toEqual({ auth: {} });
    expect(browserFactory).toHaveBeenCalledWith("http://127.0.0.1:55421", "local-anon-key");
  });

  it("adapts server cookies for reads and response writes", async () => {
    const set = vi.fn();
    const cookieStore = { getAll: vi.fn(() => [{ name: "sb", value: "token" }]), set };
    cookiesFactory.mockResolvedValue(cookieStore);
    const { createClient } = await import("@/lib/supabase/server");
    await createClient();
    const options = (serverFactory.mock.calls[0] as unknown[] | undefined)?.[2] as {
      cookies: {
        getAll: () => unknown;
        setAll: (
          values: Array<{ name: string; value: string; options?: Record<string, boolean> }>,
        ) => void;
      };
    };
    expect(options.cookies.getAll()).toEqual([{ name: "sb", value: "token" }]);
    options.cookies.setAll([{ name: "sb", value: "next", options: { httpOnly: true } }]);
    expect(set).toHaveBeenCalledWith("sb", "next", { httpOnly: true });
  });
});
