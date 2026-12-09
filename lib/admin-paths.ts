// AJM's primary workspace has short public URLs; its data/API scope stays unchanged.
export const adminPages = [
  { path: "/dashboard", segment: "overview" },
  { path: "/progres", segment: "operations" },
  { path: "/keuangan", segment: "finance" },
  { path: "/po", segment: "projects" },
  { path: "/portal", segment: "portal" },
  { path: "/pengaturan", segment: "settings" },
  { path: "/viewer", segment: "viewer" },
] as const;

export function primaryAdminPath(path: string): string {
  const match = path.match(/^\/w\/ajm(?=\/|[?#]|$)(?:\/([^/?#]+))?(.*)$/);
  if (!match) return path;
  const entry = adminPages.find(page => page.segment === (match[1] || "overview"));
  return entry ? entry.path + (match[2] === "/" ? "" : match[2]) : path;
}

export function workspaceAdminPath(path: string): string {
  const entry = adminPages.find(page => path === page.path || path.startsWith(page.path + "/") || path.startsWith(page.path + "?") || path.startsWith(page.path + "#"));
  return entry ? "/w/ajm/" + entry.segment + path.slice(entry.path.length) : path;
}

export function isShortAdminPath(path: string): boolean {
  return /^\/(?:dashboard|progres|keuangan|po|portal|pengaturan|viewer)(?:\/[a-z0-9-]+)*(?:\?[^\\\s]*)?$/.test(path);
}
