/** Prefix Digitraffic paths with the deployment's API origin, if configured. */
export function apiUrl(path: string): string {
  const base = (import.meta.env.VITE_API_BASE ?? "").replace(/\/+$/, "");
  return `${base}${path}`;
}
