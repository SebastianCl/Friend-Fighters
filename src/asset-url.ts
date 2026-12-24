/** Resolve public assets and pages under Vite's configured base path. */
export function assetUrl(path: string): string {
  if (/^(?:[a-z]+:|data:|blob:)/i.test(path)) return path;
  const base = import.meta.env.BASE_URL;
  return `${base}${path.replace(/^\/+/, "")}`;
}

