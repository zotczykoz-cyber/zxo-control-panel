// A tiny local server for the demo: `node server.mjs [--port 4310] [--name Site]`.
import http from "node:http";
import { texts } from "./site/texts.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const port = Number(arg("port", 4310));
const name = arg("name", "Site");

http
  .createServer((req, res) => {
    console.log(`${new Date().toLocaleTimeString()} ${req.method} ${req.url}`);
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><meta charset="utf-8"><title>${texts.title}: ${name}</title><body style="font: 18px system-ui; padding: 48px"><h1>${texts.title}</h1><p>${texts.tagline}</p><p>${name} is running on port ${port}. This is a demo page.</p>`);
  })
  .listen(port, () => console.log(`${name} ready: http://localhost:${port}`));
