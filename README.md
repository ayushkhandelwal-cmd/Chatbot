# ALTA Assistant — Landing Page Chatbot

An AI-powered admissions assistant for [altaschool.tech](https://www.altaschool.tech).

**Flow:** capture name + phone once → live AI chat grounded in ALTA's program info →
topic chips that refill from a pool → one-tap callback (reuses the captured number).

## How it works

- `src/AltaChatbot.jsx` — the React widget (UI + chat logic).
- `api/chat.js` — a serverless proxy that calls the Anthropic API. **The API key lives
  only here, as an environment variable** — never in the frontend.

The browser calls `/api/chat`, the proxy adds the secret key and forwards to Anthropic.

## Run locally

```bash
npm install
cp .env.example .env.local      # then paste your real key into .env.local
npm run dev
```

> Note: `npm run dev` (Vite) serves the frontend but not the `/api` function.
> To test chat locally, run `vercel dev` (Vercel CLI) instead, which serves both.

## Deploy (Vercel)

1. Push this repo to GitHub (see below).
2. Go to vercel.com → New Project → import this repo.
3. In Project Settings → Environment Variables, add:
   `ANTHROPIC_API_KEY` = your key from console.anthropic.com
4. Deploy. Vercel redeploys automatically on every push to `main`.

## Lead capture (to-do)

The callback step currently confirms on screen only. To store leads, add an
`api/lead.js` endpoint that POSTs `{ name, phone }` to your CRM / Google Sheet /
email, and call it from `startChat()` in `AltaChatbot.jsx`.

## Embedding into altaschool.tech

If the live site is already React, import `<AltaChatbot />` directly.
If it is not React, build this as a standalone embed bundle that mounts into a
`<div id="alta-chat">` you paste into the site.
