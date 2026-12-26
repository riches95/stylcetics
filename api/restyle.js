/**
 * Stylcetics AI Room Restyle — Vercel serverless function
 *
 * GET  /api/restyle  → { available, comingSoon }
 * POST /api/restyle  → restyle an uploaded room photo with Gemini image editing
 *
 * Env:
 *   GEMINI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY
 *   GEMINI_IMAGE_MODEL (optional override)
 */

const MODEL_ID = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";
const FALLBACK_MODELS = ["gemini-3.1-flash-image", "gemini-3.1-flash-lite-image", "gemini-2.5-flash-image"];
const DAILY_LIMIT = 3;
const WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_IMAGE_BYTES = 2.5 * 1024 * 1024;
const MAX_NOTE = 400;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

const ROOM_TYPES = {
  living: "living room",
  bedroom: "bedroom",
  office: "office or guest room",
  kitchen: "kitchen or dining room"
};

const STYLES = {
  signature:
    "Signature Stylcetics: bold painted accent walls, geometric or panel moulding, wood slat feature walls, warm brass lighting and hardware, layered textiles, collected art, and a finished, livable Dallas interior.",
  "soft-modern":
    "Soft Modern Neutral: warm ivory, oat, taupe, and stone; quiet millwork; linen and boucle textiles; pale oak; brushed brass used sparingly; calm, airy, and tailored.",
  moody:
    "Moody and Dramatic: deep teal, navy, charcoal, or espresso walls; richer contrast; brass or antique gold lighting; velvet or heavy linen; evening atmosphere that still feels residential.",
  eclectic:
    "Colorful Eclectic: confident color blocking, patterned textiles, mixed woods, collected objects, artful gallery moments, and a joyful but composed Stylcetics point of view."
};

/** Best-effort in-memory limiter. See README for Vercel limitations. */
const hits = new Map();

function getApiKey() {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "";
}

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return (req.socket && req.socket.remoteAddress) || "unknown";
}

function pruneHits(now) {
  for (const [ip, stamps] of hits.entries()) {
    const next = stamps.filter((t) => now - t < WINDOW_MS);
    if (next.length) hits.set(ip, next);
    else hits.delete(ip);
  }
}

function rateLimit(ip) {
  const now = Date.now();
  pruneHits(now);
  const stamps = hits.get(ip) || [];
  if (stamps.length >= DAILY_LIMIT) {
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - stamps[0])) / 1000));
    return { ok: false, remaining: 0, retryAfterSec };
  }
  stamps.push(now);
  hits.set(ip, stamps);
  return { ok: true, remaining: DAILY_LIMIT - stamps.length, retryAfterSec: 0 };
}

function send(res, status, body, extraHeaders) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (extraHeaders) {
    Object.entries(extraHeaders).forEach(([k, v]) => res.setHeader(k, v));
  }
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === "string") {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  return JSON.parse(raw);
}

function decodeImage(image, mimeType) {
  if (typeof image !== "string" || !image) {
    return { error: "Please upload a room photo." };
  }
  const cleaned = image.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "").replace(/\s/g, "");
  if (!/^[A-Za-z0-9+/]+=*$/.test(cleaned.slice(0, 80)) && cleaned.length > 80) {
    // still try decode; some payloads are valid even if the prefix check is strict
  }
  let buffer;
  try {
    buffer = Buffer.from(cleaned, "base64");
  } catch (err) {
    return { error: "The photo could not be read. Try another image." };
  }
  if (!buffer.length) return { error: "The photo could not be read. Try another image." };
  if (buffer.length > MAX_IMAGE_BYTES) {
    return { error: "That photo is too large. Please use a smaller image." };
  }
  const mime = String(mimeType || "image/jpeg").toLowerCase();
  if (!ALLOWED_MIME.has(mime)) {
    return { error: "Please upload a JPEG, PNG, or WebP photo." };
  }
  if (!looksLikeImage(buffer, mime)) {
    return { error: "That file does not look like a photo. Please try another image." };
  }
  return { buffer, mime, base64: cleaned };
}

function looksLikeImage(buffer, mime) {
  if (buffer.length < 12) return false;
  if (mime === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8;
  if (mime === "image/png") {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mime === "image/webp") {
    return buffer.slice(0, 4).toString("ascii") === "RIFF" && buffer.slice(8, 12).toString("ascii") === "WEBP";
  }
  return false;
}

function sanitizeNote(note) {
  if (typeof note !== "string") return "";
  return note.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, MAX_NOTE);
}

function buildPrompt(roomType, style, note) {
  const roomLabel = ROOM_TYPES[roomType];
  const styleLabel = STYLES[style];
  const noteLine = note
    ? `The homeowner added this note. Honor it only when it does not change architecture, camera, or layout: "${note}"`
    : "The homeowner did not add extra notes.";

  return [
    "You are restyling a real interior photograph for Stylcetics, a Dallas interior styling studio.",
    "Edit the provided photo. Return one photorealistic interior photograph.",
    "",
    "KEEP IDENTICAL:",
    "- architecture, walls, ceiling, floor plane, windows, doors, openings, columns, and built-in structure",
    "- camera position, lens perspective, crop, vanishing points, and room proportions",
    "- window view, daylight direction, and the overall spatial layout",
    "- the identity of the room as the same physical space",
    "",
    "RESTYLE ONLY:",
    "- wall treatments, paint, panel moulding, and wood-slat features that sit on existing walls",
    "- furniture, rugs, window textiles, bedding, lighting fixtures, hardware, art, and accessories",
    "- decorative objects and layered textiles",
    "",
    `This is a ${roomLabel}.`,
    `Style direction: ${styleLabel}`,
    noteLine,
    "",
    "Do not add people, pets, text, logos, watermarks, or extra rooms.",
    "Do not change the photograph into an illustration, CGI, or collage.",
    "Keep the result believable as a Stylcetics styled room of the same space.",
    "",
    "After the image, reply with JSON only, no markdown, in this exact shape:",
    '{"summary":"one sentence","palette":[{"name":"Deep Teal","hex":"#1B4D4F"}],"keyPieces":["piece one","piece two","piece three"]}'
  ].join("\n");
}

function extractParts(payload) {
  const candidates = payload && payload.candidates;
  const parts =
    candidates &&
    candidates[0] &&
    candidates[0].content &&
    Array.isArray(candidates[0].content.parts)
      ? candidates[0].content.parts
      : [];
  let image = null;
  let mimeType = "image/png";
  const texts = [];
  for (const part of parts) {
    if (part.thought) continue;
    if (part.text) texts.push(part.text);
    const inline = part.inlineData || part.inline_data;
    if (inline && inline.data) {
      image = inline.data;
      mimeType = inline.mimeType || inline.mime_type || mimeType;
    }
  }
  return { image, mimeType, text: texts.join("\n").trim() };
}

function parseGuide(text, style, roomType) {
  const fallback = fallbackGuide(style, roomType);
  if (!text) return fallback;
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return fallback;
  try {
    const parsed = JSON.parse(match[0]);
    const palette = Array.isArray(parsed.palette)
      ? parsed.palette
          .filter((c) => c && c.name)
          .slice(0, 6)
          .map((c) => ({
            name: String(c.name).slice(0, 40),
            hex: /^#[0-9A-Fa-f]{6}$/.test(c.hex) ? c.hex : "#C6A468"
          }))
      : fallback.palette;
    const keyPieces = Array.isArray(parsed.keyPieces)
      ? parsed.keyPieces.map((p) => String(p).slice(0, 80)).filter(Boolean).slice(0, 8)
      : fallback.keyPieces;
    return {
      summary: String(parsed.summary || fallback.summary).slice(0, 240),
      palette: palette.length ? palette : fallback.palette,
      keyPieces: keyPieces.length ? keyPieces : fallback.keyPieces
    };
  } catch (err) {
    return fallback;
  }
}

function fallbackGuide(style, roomType) {
  const palettes = {
    signature: [
      { name: "Deep Teal", hex: "#1B4D4F" },
      { name: "Warm Brass", hex: "#C6A468" },
      { name: "Ivory", hex: "#F3EDE4" },
      { name: "Walnut", hex: "#5A3A2B" }
    ],
    "soft-modern": [
      { name: "Oat Linen", hex: "#E3DACE" },
      { name: "Stone", hex: "#C9C1B6" },
      { name: "Pale Oak", hex: "#C4A882" },
      { name: "Soft Brass", hex: "#E0C593" }
    ],
    moody: [
      { name: "Navy Tray", hex: "#1E2F4A" },
      { name: "Charcoal", hex: "#2C2C2C" },
      { name: "Antique Brass", hex: "#C6A468" },
      { name: "Rust", hex: "#8A4632" }
    ],
    eclectic: [
      { name: "Mustard", hex: "#C4A035" },
      { name: "Blush", hex: "#C9A394" },
      { name: "Teal", hex: "#1B4D4F" },
      { name: "Cream", hex: "#F6F2EC" }
    ]
  };
  const pieces = {
    living: ["Statement sofa or sectional", "Layered rug", "Brass floor or table lamp", "Gallery wall or millwork moment"],
    bedroom: ["Upholstered or slatted headboard wall", "Layered bedding", "Paired bedside lighting", "Textured throw"],
    office: ["Daybed or tailored desk chair", "Wood-slat or paneled accent", "Task and ambient lighting", "Collected objects"],
    kitchen: ["Updated cabinet color or hardware", "Runner or dining textiles", "Pendant lighting", "Styled open shelving"]
  };
  return {
    summary: `A ${STYLES[style].split(":")[0]} restyle for this ${ROOM_TYPES[roomType]}.`,
    palette: palettes[style] || palettes.signature,
    keyPieces: pieces[roomType] || pieces.living
  };
}

async function callGemini(apiKey, model, mimeType, base64, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body = {
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data: base64 } },
          { text: prompt }
        ]
      }
    ],
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
      imageConfig: { imageSize: "1K" }
    }
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 55000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const payload = await response.json().catch(() => ({}));
    return { response, payload };
  } finally {
    clearTimeout(timer);
  }
}

function modelMissing(status, payload) {
  if (status === 404) return true;
  const message = String((payload && payload.error && payload.error.message) || "").toLowerCase();
  return message.includes("not found") || message.includes("not supported");
}

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Allow", "GET, POST, OPTIONS");
    res.end();
    return;
  }

  const apiKey = getApiKey();

  if (req.method === "GET") {
    send(res, 200, {
      available: Boolean(apiKey),
      comingSoon: !apiKey,
      model: apiKey ? MODEL_ID : null
    });
    return;
  }

  if (req.method !== "POST") {
    send(res, 405, { error: "Method not allowed." }, { Allow: "GET, POST" });
    return;
  }

  if (!apiKey) {
    send(res, 503, {
      comingSoon: true,
      error: "The restyle studio is being prepared. Please check back soon."
    });
    return;
  }

  let body;
  try {
    body = await readJson(req);
  } catch (err) {
    send(res, 400, { error: "The request could not be read. Please try again." });
    return;
  }

  if (body && typeof body.botcheck === "string" && body.botcheck.trim()) {
    send(res, 400, { error: "The restyle could not be started." });
    return;
  }

  const roomType = body && body.roomType;
  const style = body && body.style;
  if (!ROOM_TYPES[roomType] || !STYLES[style]) {
    send(res, 400, { error: "Please choose a room type and a style direction." });
    return;
  }

  const decoded = decodeImage(body.image, body.mimeType);
  if (decoded.error) {
    send(res, 400, { error: decoded.error });
    return;
  }

  const ip = clientIp(req);
  const limited = rateLimit(ip);
  if (!limited.ok) {
    send(
      res,
      429,
      {
        error: "This preview is limited to 3 restyles per day. Please try again tomorrow, or book a consultation."
      },
      { "Retry-After": String(limited.retryAfterSec) }
    );
    return;
  }

  const note = sanitizeNote(body.note);
  const prompt = buildPrompt(roomType, style, note);
  const models = [MODEL_ID, ...FALLBACK_MODELS.filter((m) => m !== MODEL_ID)];

  let lastError = "The restyle could not be generated just now. Please try again.";
  for (const model of models) {
    try {
      const { response, payload } = await callGemini(apiKey, model, decoded.mime, decoded.base64, prompt);
      if (!response.ok) {
        if (modelMissing(response.status, payload)) continue;
        const apiMessage = payload && payload.error && payload.error.message;
        lastError =
          response.status === 429
            ? "The restyle service is busy. Please wait a moment and try again."
            : "The restyle could not be generated just now. Please try again.";
        if (apiMessage && /safety|blocked|prohibited/i.test(apiMessage)) {
          lastError = "That photo could not be restyled. Please try a different room image.";
        }
        break;
      }
      const extracted = extractParts(payload);
      if (!extracted.image) {
        lastError = "The restyle service returned no image. Please try another photo.";
        continue;
      }
      const guide = parseGuide(extracted.text, style, roomType);
      send(res, 200, {
        image: extracted.image,
        mimeType: extracted.mimeType,
        model,
        remaining: limited.remaining,
        guide
      });
      return;
    } catch (err) {
      lastError =
        err && err.name === "AbortError"
          ? "The restyle took too long. Please try again with a simpler photo."
          : "The restyle could not be generated just now. Please try again.";
    }
  }

  send(res, 502, { error: lastError });
};

module.exports.config = {
  maxDuration: 60,
  api: {
    bodyParser: {
      sizeLimit: "4mb"
    }
  }
};
