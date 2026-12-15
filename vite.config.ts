import { existsSync, readFileSync, statSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { withResumeBase } from "./scripts/resume-base";

const outputDirectory = path.resolve(import.meta.dirname, "docs");

function staticRoutePreview(): Plugin {
  let resolvedOutput = outputDirectory;
  let basePath = "";
  const localPath = (pathname: string) => !basePath ? pathname : pathname === basePath ? "/" : pathname.startsWith(basePath + "/") ? pathname.slice(basePath.length) : null;
  return {
    name: "static-route-preview",
    configResolved(config) {
      resolvedOutput = path.resolve(config.root, config.build.outDir);
      basePath = new URL(config.base, "http://local.test").pathname.replace(/\/$/, "");
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !["GET", "HEAD"].includes(req.method ?? "GET")) return next();
        let route: string;
        try { route = decodeURIComponent(new URL(req.url, "http://dev.local").pathname); }
        catch { res.statusCode = 400; res.end("Invalid URL"); return; }
        const local = localPath(route);
        if (local === null) return next();
        route = local;
        if (["/resume", "/resume/", "/resume.html"].includes(route)) {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          const html = readFileSync(path.resolve(import.meta.dirname, "client/public/resume.html"), "utf8");
          res.end(req.method === "HEAD" ? undefined : withResumeBase(html, server.config.base));
          return;
        }
        if (route === "/index.html") route = "/";
        else if (route.endsWith(".html")) route = route.slice(0, -5);
        if (/\.[^/]+$/.test(route) || route.startsWith("/src/") || route.startsWith("/@") || route.startsWith("/node_modules/")) return next();
        route = route.replace(/\/$/, "") || "/";
        try {
          const { renderDocument, readingRoutes } = await server.ssrLoadModule("/src/vn/templates.ts");
          const template = readFileSync(path.resolve(import.meta.dirname, "client/index.html"), "utf8");
          const html = await server.transformIndexHtml(req.url, renderDocument(template, route, server.config.base));
          res.statusCode = readingRoutes.includes(route) ? 200 : 404;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(req.method === "HEAD" ? undefined : html);
        } catch (error) { next(error); }
      });
    },
    // Preview uses the same canonical documents as the static host.
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !["GET", "HEAD"].includes(req.method ?? "GET")) return next();
        let pathname: string;
        try { pathname = decodeURIComponent(new URL(req.url, "http://preview.local").pathname); }
        catch { res.statusCode = 400; res.end("Invalid URL"); return; }
        const local = localPath(pathname);
        if (local === null) return next();
        pathname = local;
        const target = path.resolve(resolvedOutput, `.${pathname}`);
        const inside = target === resolvedOutput || target.startsWith(resolvedOutput + path.sep);
        const candidates = [target, `${target}.html`, path.join(target, "index.html")];
        if (inside && candidates.some(file => existsSync(file) && statSync(file).isFile())) return next();
        res.statusCode = 404;
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache");
        res.end(req.method === "HEAD" ? undefined : readFileSync(path.join(resolvedOutput, "404.html")));
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  // Parallel checkouts can share dependencies but must not replace each other's optimized modules.
  cacheDir: path.resolve(import.meta.dirname, "node_modules", `.vite-${path.basename(import.meta.dirname)}-${mode}`),
  plugins: [
    react(),
    staticRoutePreview(),
  ],
  assetsInclude: [
    "**/*.JPEG",
    "**/*.JPG",
    "**/*.jpeg",
    "**/*.jpg",
    "**/*.pdf",
    "**/*.PDF",
  ],
  resolve: {
    dedupe: ["react", "react-dom", "three"],
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  base: "/",
  build: {
    outDir: outputDirectory,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(import.meta.dirname, "client/index.html"),
        "resume-art": path.resolve(import.meta.dirname, "client/src/vn/resume-art.ts"),
      },
    },
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
}));
