import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

type ServerClientOptions = {
  writeCookies?: boolean;
};

export async function createClient({ writeCookies = false }: ServerClientOptions = {}) {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (values) => {
          if (!writeCookies) return;
          values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        },
      },
    },
  );
}
