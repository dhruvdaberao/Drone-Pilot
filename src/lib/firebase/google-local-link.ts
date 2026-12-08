/**
 * Returns an sslip.io domain URL when accessed via a raw IPv4 LAN address
 * so Google OAuth popups can use a Firebase-authorized domain name.
 */
export function getGoogleLocalLink(): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname;
  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  if (!isIpv4) return null;
  const port = window.location.port ? `:${window.location.port}` : "";
  return `${window.location.protocol}//${host.replace(/\./g, "-")}.sslip.io${port}${window.location.pathname}`;
}
