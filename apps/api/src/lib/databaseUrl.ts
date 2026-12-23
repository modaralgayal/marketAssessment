const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "db"]);

/**
 * Returns the DATABASE_URL that Prisma should use.
 *
 * In production, any non-local database must use TLS. If the URL has no
 * `sslmode`, `sslmode=require` is added (encrypts the connection). An explicit
 * `sslmode=disable` (or `sslmode=allow` / `prefer`, which may fall back to
 * plaintext) is rejected for non-local hosts. Certificate verification is not
 * forced here because the managed providers (Render, Supabase) use certificates
 * that are not in Node's default trust store; set `sslmode=verify-full` with
 * `sslrootcert` to enable it.
 *
 * Local and test URLs are returned unchanged.
 */
export function resolveDatabaseUrl(raw: string, nodeEnv: string): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("DATABASE_URL is not a valid URL");
  }

  if (nodeEnv !== "production" || LOCAL_HOSTS.has(url.hostname)) {
    return raw;
  }

  const sslmode = url.searchParams.get("sslmode");
  if (sslmode === null) {
    // uselibpqcompat=true gives libpq semantics for `require` (encrypt, no
    // certificate check). Without it, pg-connection-string treats `require` as
    // verify-full, which fails if the provider's CA is not in Node's trust store.
    url.searchParams.set("sslmode", "require");
    url.searchParams.set("uselibpqcompat", "true");
    return url.toString();
  }
  if (["disable", "allow", "prefer"].includes(sslmode)) {
    throw new Error(
      `DATABASE_URL sslmode=${sslmode} is not allowed in production for a non-local host; use require, verify-ca or verify-full`,
    );
  }
  return raw;
}
