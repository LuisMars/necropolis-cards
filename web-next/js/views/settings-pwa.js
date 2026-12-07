/**
 * Offline use and updates (port of web/js/pwa.js without its fixed DOM ids).
 * The service worker is registered on real hosts only: on localhost the dev
 * server would hand out the old app's cached files. Add ?sw to try it there.
 * A new version waits until the player presses Update; nothing reloads alone.
 */
const HOUR = 60 * 60 * 1000;

export const pwa = {
  supported: typeof navigator !== "undefined" && "serviceWorker" in navigator,
  version: "",
  result: "",            // "", checking, uptodate, available, offline, unsupported
  waiting: false,
  canInstall: false,
  ios: false,
};

let reg = null, deferredPrompt = null, onChange = () => {}, started = false, controlled = false;

const standalone = () => { try { return !!(matchMedia("(display-mode: standalone)").matches || navigator.standalone); } catch { return false; } };
const iosSafari = () => {
  const ua = navigator.userAgent || "";
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
};
const tell = () => {
  pwa.canInstall = !standalone() && !!deferredPrompt;
  pwa.ios = !standalone() && !deferredPrompt && iosSafari();
  pwa.waiting = !!((controlled || navigator.serviceWorker?.controller) && reg?.waiting);
  onChange(pwa);
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredPrompt = e; tell(); });
  window.addEventListener("appinstalled", () => { deferredPrompt = null; tell(); });
}

async function readVersion() {
  const w = reg?.active || navigator.serviceWorker.controller;
  if (!w) return "";
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    const timer = setTimeout(() => resolve(""), 2000);
    ch.port1.onmessage = (e) => { clearTimeout(timer); resolve(String(e.data || "")); };
    try { w.postMessage({ type: "GET_VERSION" }, [ch.port2]); } catch { clearTimeout(timer); resolve(""); }
  });
}

const devHost = () => /^(localhost|127\.|\[::1\])/.test(location.hostname) && !/[?&]sw\b/.test(location.search);

/** Start once; `cb(pwa)` runs whenever something changes. */
export function startPwa(cb) {
  onChange = cb || onChange;
  if (started) return;
  started = true;
  pwa.ios = !standalone() && iosSafari();
  if (!pwa.supported) return;
  controlled = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!controlled) { controlled = true; return; }
    if (reloaded) return;
    reloaded = true;
    location.reload();
  });
  if (devHost()) { pwa.result = "unsupported"; return; }
  const watch = (w) => w.addEventListener("statechange", () => { if (w.state === "installed") tell(); });
  const go = async () => {
    try { reg = await navigator.serviceWorker.register("sw.js", { scope: "./", updateViaCache: "none" }); } catch { reg = null; }
    if (!reg) return;
    if (reg.installing) watch(reg.installing);
    reg.addEventListener("updatefound", () => { if (reg.installing) watch(reg.installing); });
    pwa.version = await readVersion();
    if (!pwa.version) navigator.serviceWorker.ready.then(async () => { pwa.version = await readVersion(); tell(); }, () => {});
    tell();
    quiet();
  };
  if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") quiet(); });
  setInterval(quiet, HOUR);
}

async function quiet() {
  if (!reg || navigator.onLine === false) return;
  try { await reg.update(); } catch {}
}

/** Ask for a newer worker; resolves to the result key. */
export async function checkUpdate() {
  if (!pwa.supported || !reg) { pwa.result = "unsupported"; tell(); return pwa.result; }
  if (navigator.onLine === false) { pwa.result = "offline"; tell(); return pwa.result; }
  pwa.result = "checking"; tell();
  try {
    await reg.update();
    const installing = reg.installing;
    if (installing && installing.state !== "installed") {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 120000);
        installing.addEventListener("statechange", () => {
          if (["installed", "activated", "redundant"].includes(installing.state)) { clearTimeout(timer); resolve(); }
        });
      });
    }
    pwa.result = ((controlled || navigator.serviceWorker.controller) && reg.waiting) ? "available" : "uptodate";
  } catch { pwa.result = "offline"; }
  tell();
  return pwa.result;
}

export function applyUpdate() { reg?.waiting?.postMessage({ type: "SKIP_WAITING" }); }

export async function install() {
  const ev = deferredPrompt;
  if (!ev) return;
  deferredPrompt = null;
  tell();
  try { await ev.prompt(); await ev.userChoice; } catch {}
  tell();
}
