// Tiny static server (Bun, no deps):  bun server.mjs [port]
// Serves biz/ so the 3D build can import the shared rules from ../100k-run/src/.
const port = Number(process.argv[2] ?? 8092);
const root = new URL("../", import.meta.url);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const server = Bun.serve({
  port,
  async fetch(req) {
    let path = decodeURIComponent(new URL(req.url).pathname);
    if (path === "/") return Response.redirect("/100k-run-3d/", 302);
    if (path.endsWith("/")) path += "index.html";
    const url = new URL("." + path, root);
    if (!url.href.startsWith(root.href)) return new Response("forbidden", { status: 403 });
    const file = Bun.file(url);
    if (!(await file.exists())) return new Response("not found", { status: 404 });
    const type = TYPES[path.slice(path.lastIndexOf("."))] ?? "application/octet-stream";
    return new Response(file, { headers: { "content-type": type, "cache-control": "no-store" } });
  },
});
console.log(`$100K RUN 3D → http://localhost:${server.port}/100k-run-3d/`);
