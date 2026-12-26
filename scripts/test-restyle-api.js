#!/usr/bin/env node
const assert = require("assert");
const handler = require("../api/restyle.js");

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: "",
    setHeader(k, v) {
      this.headers[k] = v;
    },
    end(chunk) {
      this.body = chunk || "";
    }
  };
}

async function invoke(method, body, env) {
  const prev = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GOOGLE_GENERATIVE_AI_API_KEY: process.env.GOOGLE_GENERATIVE_AI_API_KEY
  };
  process.env.GEMINI_API_KEY = env.GEMINI_API_KEY || "";
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = env.GOOGLE_GENERATIVE_AI_API_KEY || "";
  const req = {
    method,
    headers: { "x-forwarded-for": env.ip || "203.0.113.10" },
    body: body || undefined,
    socket: { remoteAddress: "127.0.0.1" }
  };
  const res = mockRes();
  await handler(req, res);
  process.env.GEMINI_API_KEY = prev.GEMINI_API_KEY;
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = prev.GOOGLE_GENERATIVE_AI_API_KEY;
  return { status: res.statusCode, json: res.body ? JSON.parse(res.body) : {} };
}

(async () => {
  const missing = await invoke("GET", null, {});
  assert.strictEqual(missing.status, 200);
  assert.strictEqual(missing.json.available, false);
  assert.strictEqual(missing.json.comingSoon, true);

  const postMissing = await invoke("POST", { roomType: "living", style: "signature", image: "abc" }, {});
  assert.strictEqual(postMissing.status, 503);
  assert.strictEqual(postMissing.json.comingSoon, true);

  const badType = await invoke(
    "POST",
    { roomType: "living", style: "signature", mimeType: "image/gif", image: Buffer.from("not-an-image").toString("base64") },
    { GEMINI_API_KEY: "test-key", ip: "203.0.113.11" }
  );
  assert.strictEqual(badType.status, 400);

  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07]);
  const honeypot = await invoke(
    "POST",
    {
      roomType: "living",
      style: "signature",
      mimeType: "image/jpeg",
      image: jpeg.toString("base64"),
      botcheck: "spam"
    },
    { GEMINI_API_KEY: "test-key", ip: "203.0.113.12" }
  );
  assert.strictEqual(honeypot.status, 400);

  console.log("restyle api checks passed");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
