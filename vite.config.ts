import { createHash } from "node:crypto";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const hash = (code: string) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`;

const policy = (html: string) => {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => hash(code));
  return [
    "default-src 'none'",
    `script-src 'self' ${inline.join(" ")} https://static.cloudflareinsights.com/beacon.min.js`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://api.web3forms.com https://cloudflareinsights.com",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
};

const contentSecurityPolicy: Plugin = {
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (html) => [
      { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy(html) }, injectTo: "head-prepend" },
      { tag: "meta", attrs: { name: "referrer", content: "strict-origin-when-cross-origin" }, injectTo: "head-prepend" },
    ],
  },
};

export default defineConfig({
  plugins: [react(), contentSecurityPolicy],
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
});
