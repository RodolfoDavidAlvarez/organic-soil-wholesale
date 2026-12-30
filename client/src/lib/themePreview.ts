/** Gift-card theme controls stay hidden unless the URL asks for them. */
export function isThemePreviewRequested(search = typeof window === "undefined" ? "" : window.location.search) {
  return new URLSearchParams(search).get("theme-preview") === "1";
}
