#!/usr/bin/env node
/**
 * Local static server with a mocked /api/restyle response.
 * Used when no Gemini key is available. Not deployed.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const ROOT = path.join(__dirname, "..");
const PORT = Number(process.env.PORT || 4173);
const COMING_SOON = process.env.COMING_SOON === "1";
const DELAY_MS = Number(process.env.MOCK_DELAY_MS || 2200);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8"
};

function send(res, status, body, headers) {
  res.writeHead(status, headers);
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (url.pathname === "/api/restyle") {
    if (req.method === "GET") {
      send(
        res,
        200,
        JSON.stringify({
          available: !COMING_SOON,
          comingSoon: COMING_SOON,
          model: COMING_SOON ? null : "mock-gemini-nano-banana-2.1"
        }),
        { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
      );
      return;
    }
    if (req.method === "POST") {
      if (COMING_SOON) {
        send(res, 503, JSON.stringify({ comingSoon: true, error: "Coming soon" }), {
          "Content-Type": "application/json; charset=utf-8"
        });
        return;
      }
      let body = {};
      try {
        body = JSON.parse((await readBody(req)) || "{}");
      } catch (err) {
        send(res, 400, JSON.stringify({ error: "Bad JSON" }), { "Content-Type": "application/json" });
        return;
      }
      if (body.botcheck) {
        send(res, 400, JSON.stringify({ error: "The restyle could not be started." }), {
          "Content-Type": "application/json"
        });
        return;
      }
      await new Promise((r) => setTimeout(r, DELAY_MS));
      const afterPath = path.join(ROOT, "assets/images/work/after-living-1280.jpg");
      const image = fs.readFileSync(afterPath).toString("base64");
      send(
        res,
        200,
        JSON.stringify({
          image,
          mimeType: "image/jpeg",
          model: "mock-gemini-nano-banana-2.1",
          remaining: 2,
          guide: {
            summary: "A Signature Stylcetics living room with a media wall, layered seating, and warm wood finishes.",
            palette: [
              { name: "Deep Teal", hex: "#1B4D4F" },
              { name: "Warm Brass", hex: "#C6A468" },
              { name: "Ivory", hex: "#F3EDE4" },
              { name: "Walnut", hex: "#5A3A2B" }
            ],
            keyPieces: [
              "Media wall with warm wood",
              "Layered sofa and lounge chair",
              "Brass lighting",
              "Textured rug and throws"
            ]
          }
        }),
        { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
      );
      return;
    }
    send(res, 405, "Method not allowed");
    return;
  }

  let filePath = path.join(ROOT, decodeURIComponent(url.pathname));
  if (url.pathname === "/") filePath = path.join(ROOT, "index.html");
  if (!filePath.startsWith(ROOT)) {
    send(res, 403, "Forbidden");
    return;
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      send(res, 404, "Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    send(res, 200, fs.readFileSync(filePath), { "Content-Type": MIME[ext] || "application/octet-stream" });
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Mock restyle server on http://127.0.0.1:${PORT} comingSoon=${COMING_SOON}`);
});
