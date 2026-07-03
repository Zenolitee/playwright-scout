export function normalizeUrl(rawUrl: string): string {
  const url = new URL(rawUrl);
  url.hash = "";
  const removable = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
  for (const key of removable) url.searchParams.delete(key);
  const sorted = [...url.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b));
  url.search = "";
  for (const [key, value] of sorted) url.searchParams.append(key, value);
  return url.toString().replace(/\/$/, "");
}

export function isSameOrigin(candidate: string, origin: string): boolean {
  try {
    return new URL(candidate).origin === new URL(origin).origin;
  } catch {
    return false;
  }
}

export function isProductionUrl(rawUrl: string): boolean {
  const host = new URL(rawUrl).hostname.toLowerCase();
  return !["localhost", "127.0.0.1", "0.0.0.0"].includes(host) && !host.endsWith(".local") && !host.includes("staging") && !host.includes("dev");
}

export function pathFromUrl(rawUrl: string): string {
  const url = new URL(rawUrl);
  return `${url.pathname}${url.search}`;
}
