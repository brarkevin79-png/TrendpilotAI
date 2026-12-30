// True only inside the installed store app (iOS/Android shell). The website on
// computers and in phone browsers never matches, so it keeps its current layout.
export function isNativeApp() {
  if (typeof window === "undefined") return false;
  if (window.base44App) return true;
  try {
    const flag = sessionStorage.getItem("base44_native");
    if (flag === "1") return true;
    if (new URLSearchParams(window.location.search).get("base44_native") === "1") {
      sessionStorage.setItem("base44_native", "1");
      return true;
    }
  } catch {
    // storage can be blocked; fall back to the live check below
  }
  return false;
}

export function nativePlatform() {
  if (typeof window === "undefined") return null;
  return window.base44App?.platform || null;
}