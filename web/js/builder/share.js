/**
 * Full share links: a whole gathering (names, campaign, treasury, history)
 * deflated into the address-bar hash, "#import=<base64url>". Unlike the
 * Companion App link, which carries only IDs, this one round-trips.
 */

import { FORMAT } from "./gathering.js";

export const SHARE_PREFIX = "import=";

const toB64 = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64 = (t) => {
  const s = atob(t.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, c => c.charCodeAt(0));
};

async function pipe(bytes, stream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** The hash payload (no "#import=") for a gathering. */
export async function encodeShare(gathering) {
  const bytes = new TextEncoder().encode(JSON.stringify(gathering));
  return toB64(await pipe(bytes, new CompressionStream("deflate-raw")));
}

/** Pull the payload out of a full URL or a "#import=..." hash; null when none. */
export function sharePayload(input) {
  const s = String(input || "").trim();
  const i = s.indexOf(SHARE_PREFIX);
  if (i < 0) return null;
  if (i > 0 && !/[#&?]/.test(s[i - 1])) return null;
  const p = s.slice(i + SHARE_PREFIX.length).split(/[&\s]/)[0];
  return /^[A-Za-z0-9_-]+$/.test(p) ? p : null;
}

export const isShare = (input) => sharePayload(input) != null;

/** The gathering in a share link, or null when it is damaged or not a gathering. */
export async function decodeShare(input) {
  const p = sharePayload(input);
  if (!p) return null;
  try {
    const json = new TextDecoder().decode(await pipe(fromB64(p), new DecompressionStream("deflate-raw")));
    const g = JSON.parse(json);
    return g && g.format === FORMAT && g.id && Array.isArray(g.models) ? g : null;
  } catch { return null; }
}

/** The full link to this app's page for a gathering. */
export async function shareUrl(gathering, base) {
  return `${base}#${SHARE_PREFIX}${await encodeShare(gathering)}`;
}
