import { ANALYTICS_TOKEN } from "./content";

export function startAnalytics() {
  if (!ANALYTICS_TOKEN || location.protocol !== "https:" || navigator.webdriver) return;
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.dataset.cfBeacon = JSON.stringify({ token: ANALYTICS_TOKEN, spa: false });
  document.head.append(script);
}
