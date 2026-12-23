// Runs a refresh when the shopper returns to the tab, at most once a minute.
export function onFocusRefresh(refresh, minimumGap = 60000) {
  let last = Date.now();
  const handler = () => {
    if (Date.now() - last < minimumGap) return;
    last = Date.now();
    refresh();
  };
  window.addEventListener("focus", handler);
  return () => window.removeEventListener("focus", handler);
}
