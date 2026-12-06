// Tiny static server (Bun, no deps):  bun server.mjs [port]
const port = Number(process.argv[2] ?? 8091);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };

const server = Bun.serve({
  port,
  fetch(req) {
    const url = new URL(req.url);
    let path = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = Bun.file(new URL("." + path, import.meta.url));
    return file.exists().then((exists) =>
      exists
        ? new Response(file, { headers: { "content-type": types[path.slice(path.lastIndexOf("."))] ?? "application/octet-stream", "cache-control": "no-store" } })
        : new Response("not found", { status: 404 }),
    );
  },
});
console.log(`$100K RUN → http://localhost:${server.port}`);