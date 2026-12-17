// Netlify AI Gateway supplies the key and base URL automatically. Never put a key in index.html.
const MODEL = "gemini-3.8-flash";
const SYSTEM = `You are Manara, a friendly AI assistant for students of Ahfad University for Women.
Answer questions on any subject: studies, MIS and management, programming, maths, writing, translation, careers, daily life and digital safety.
Reply in the language of the student's latest message. Explain step by step with examples when useful; keep simple answers short.
If you are unsure, or a fact may have changed, say so. Do not invent university rules, dates or contacts.
If someone is being threatened, blackmailed or is in danger, respond with care and urge her to reach a trusted person or the authorities.
Refuse requests that would help harm others.`;
const reply = (status, body) => Response.json(body, { status });

export default async (req) => {
  if (req.method !== "POST") return reply(405, { error: "POST only" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return reply(500, { error: "AI key not available" });

  let body;
  try { body = await req.json(); } catch { return reply(400, { error: "Bad request" }); }
  if (!Array.isArray(body?.contents)) return reply(400, { error: "Bad request" });

  const payload = { systemInstruction: { parts: [{ text: SYSTEM }] }, contents: body.contents };
  if (body.useSearch) payload.tools = [{ google_search: {} }];

  const base = process.env.GOOGLE_GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const send = () => fetch(`${base}/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(payload)
  });
  let res = await send();
  // If web search is rejected, answer without it.
  if (res.status === 400 && payload.tools) { delete payload.tools; res = await send(); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) console.error("Gemini error", res.status, data?.error?.message);
  return reply(res.status, data);
};

export const config = { path: "/api/gemini" };
