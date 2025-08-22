// server.js
import express from "express";
import bodyParser from "body-parser";
import fs from "fs";
import fetch from "node-fetch";
import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config();
const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(express.static("public"));

// ---- Load / Save Store ----
const storePath = "./store.json";
let store = { docs: [], embeddings: [] };
if (fs.existsSync(storePath)) {
  store = JSON.parse(fs.readFileSync(storePath, "utf-8"));
}
function saveStore() {
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2));
}

// ---- Text Chunking ----
function chunk(text, size = 300, overlap = 50) {
  const words = text.split(/\s+/);
  let chunks = [];
  let buf = [];
  for (let w of words) {
    buf.push(w);
    if (buf.join(" ").length > size) {
      chunks.push(buf.join(" "));
      buf = buf.slice(-overlap);
    }
  }
  if (buf.length) chunks.push(buf.join(" "));
  return chunks;
}

// ---- Embeddings ----
async function embedText(text) {
  const resp = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text,
    }),
  });
  const data = await resp.json();
  return data.data[0].embedding;
}

// ---- Cosine Similarity ----
function cosine(a, b) {
  let dot = 0,
    na = 0,
    nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

// ---- Chat LLM ----
async function chatLLM(messages) {
  const resp = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages,
    }),
  });
  const data = await resp.json();
  return data.choices[0].message.content;
}

// ---- Health Endpoint ----
app.get("/health", (_, res) => res.json({ ok: true }));

// ---- Train Endpoint ----
app.post("/train", async (req, res) => {
  try {
    const { sourceId, text } = req.body;
    if (!text || !sourceId)
      return res.status(400).json({ error: "sourceId and text required" });

    const pieces = chunk(text);
    for (const p of pieces) {
      const id = `${sourceId}-${crypto.randomBytes(4).toString("hex")}`;
      const emb = await embedText(p);
      store.docs.push({ id, sourceId, text: p });
      store.embeddings.push(emb);
    }
    saveStore();
    res.json({ ok: true, added: pieces.length });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

// ---- Chat Endpoint ----
app.post("/chat", async (req, res) => {
  try {
    const { message, k = 4, threshold = 0.78 } = req.body;
    if (!message) return res.status(400).json({ error: "message required" });

    const qEmb = await embedText(message);
    const scored = store.embeddings
      .map((emb, i) => ({ i, score: cosine(qEmb, emb) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, k);

    const top = scored
      .filter((s) => s.score >= threshold)
      .map((s) => store.docs[s.i]);

    const context = top
      .map((d, idx) => `[[${idx + 1} id:${d.id}]]\n${d.text}`)
      .join("\n\n");

    const sys =
      "You are a customer support assistant. Answer ONLY using the CONTEXT. If not present, say you don't know and offer to connect to a human. Include citations like [1] when you used context.";

    const messages = [
      { role: "system", content: sys },
      {
        role: "user",
        content: `CONTEXT:\n${context || "(none)"}\n\nQUESTION: ${message}`,
      },
    ];

    const answer = await chatLLM(messages);
    res.json({
      answer,
      sources: top.map((d, i) => ({ n: i + 1, id: d.id })),
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || String(e) });
  }
});

// ---- Start Server ----
app.listen(PORT, () =>
  console.log(`API running on http://localhost:${PORT}`)
);
