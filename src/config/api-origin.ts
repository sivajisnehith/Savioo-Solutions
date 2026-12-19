/** Build-time API origin. Empty keeps local same-origin development. */
export function parseApiOrigin(value: string | undefined): string {
  if (!value) return "";
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.origin !== value ||
    url.username ||
    url.password
  )
    throw new Error("VITE_API_ORIGIN must be a bare HTTPS origin");
  return url.origin;
}

export const API_ORIGIN = parseApiOrigin(import.meta.env.VITE_API_ORIGIN);
