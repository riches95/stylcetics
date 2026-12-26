# Stylcetics

Dallas interior styling and design studio website.

## Local preview

Open `index.html` through any static server, for example:

```bash
python3 -m http.server 4173
```

The AI Room Restyle API lives at `/api/restyle` and needs a Node/Vercel runtime. For a local mock of the restyle flow:

```bash
node scripts/mock-restyle-server.js
```

## AI Room Restyle

The homepage section **See your room, Stylcetics-styled** lets a visitor upload a room photo, choose a room type and style, and receive a Gemini-edited preview.

### Environment variables

Set these in the Vercel project (Production and Preview):

- `GEMINI_API_KEY` — preferred. Google Gemini API key.
- `GOOGLE_GENERATIVE_AI_API_KEY` — accepted as an alias if `GEMINI_API_KEY` is unset.
- `GEMINI_IMAGE_MODEL` — optional. Defaults to `gemini-nano-banana-2.1`.

If neither API key is set, the section shows a coming-soon state and `/api/restyle` does not call Gemini.

The key is read only on the server. Do not put it in `js/config.js` or any client file.

### Model and cost

The function calls the Gemini `generateContent` image-editing API with image-in/image-out. The default model is `gemini-nano-banana-2.1` (Nano Banana 2.1), with fallbacks to `gemini-3.1-flash-image`, `gemini-3.1-flash-lite-image`, and `gemini-2.5-flash-image` if a model id is unavailable.

At published Gemini Developer API rates, a 1K output image is about **$0.0336**, plus a small input-token charge for the uploaded photo and prompt. A typical restyle is roughly **$0.04 per generation**. Confirm current prices at https://ai.google.dev/gemini-api/docs/pricing.

### Rate limit and privacy

Each IP is limited to 3 generations per day, plus a honeypot field. The limiter is an in-memory map on the serverless instance. It resets on cold starts and is not shared across Vercel isolates, so it is a cost brake rather than a hard global quota. A durable store such as Vercel KV or Upstash would make the limit consistent.

Uploaded photos are compressed in the browser, sent to `/api/restyle`, forwarded to Gemini to create the preview, and not written to disk by this site. The page states that clearly.

To download the unwatermarked image, the visitor submits name and email through the existing Web3Forms key in `js/config.js`. The download stays locked unless Web3Forms returns success.

## Booking and contact

- Consultations book through the studio Calendly: https://calendly.com/stylcetics
- The contact form posts to Web3Forms, the same service used on https://stylcetics.com
- The public Web3Forms access key lives in `js/config.js` as `web3formsKey`
- If the form request fails, the page shows an error and a mailto link to `hello@stylcetics.com`. It never reports a fake success.

To rotate the form key, replace `web3formsKey` in `js/config.js` with the new Web3Forms access key.

## Content sources

Service names, prices, founder story, location, and social links come from stylcetics.com. Project photography includes rooms supplied by the studio owner.
