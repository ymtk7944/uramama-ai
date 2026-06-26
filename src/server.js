// 裏ママAI（仮）MVP｜LINE Messaging API × Claude API
// 8 AI WORKS（担当：八巻）
//
// 必要な環境変数（.env）：
//   LINE_CHANNEL_ACCESS_TOKEN  … LINE Developers のチャネルアクセストークン
//   LINE_CHANNEL_SECRET        … LINE チャネルシークレット（署名検証用）
//   ANTHROPIC_API_KEY          … console.anthropic.com で取得
//   CLAUDE_MODEL               … 省略時は claude-opus-4-8

const express = require("express");
const crypto = require("crypto");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { buildSystemPrompt } = require("./system_prompt");

const LINE_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN;
const LINE_SECRET = process.env.LINE_CHANNEL_SECRET;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const app = express();
// 署名検証のため raw body を保持
app.use(express.json({ verify: (req, _res, buf) => (req.rawBody = buf) }));

// 会話履歴（MVP：メモリ上で最小限のみ保持。本番はRedis等に置き換える）
// userId -> [{role, content}, ...] 直近 N ターンだけ保持
const HISTORY = new Map();
const MAX_TURNS = 8; // 直近8往復まで

// --- LINE 署名検証 ---
function verifySignature(req) {
  if (!LINE_SECRET) return true; // 未設定時はスキップ（ローカル検証用）
  const sig = req.get("x-line-signature");
  const expected = crypto
    .createHmac("sha256", LINE_SECRET)
    .update(req.rawBody)
    .digest("base64");
  return sig === expected;
}

// --- LINE からユーザー名を取得 ---
async function getLineDisplayName(userId) {
  try {
    const res = await fetch(`https://api.line.me/v2/bot/profile/${userId}`, {
      headers: { Authorization: `Bearer ${LINE_TOKEN}` },
    });
    const data = await res.json();
    return data.displayName || null;
  } catch {
    return null;
  }
}

// --- Gemini で裏ママの返信を生成 ---
async function generateReply(userId, userText) {
  const history = HISTORY.get(userId) || [];

  const displayName = await getLineDisplayName(userId);
  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: buildSystemPrompt(displayName),
  });

  const chat = model.startChat({ history });
  const result = await chat.sendMessage(userText);
  const reply = result.response.text().trim();

  // 履歴を更新（直近 MAX_TURNS 往復だけ残す）
  const updated = [
    ...history,
    { role: "user", parts: [{ text: userText }] },
    { role: "model", parts: [{ text: reply }] },
  ].slice(-MAX_TURNS * 2);
  HISTORY.set(userId, updated);

  return reply;
}

// --- LINE へ返信 ---
async function replyToLine(replyToken, text) {
  await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LINE_TOKEN}`,
    },
    body: JSON.stringify({
      replyToken,
      messages: [{ type: "text", text }],
    }),
  });
}

// --- Webhook ---
app.post("/webhook", async (req, res) => {
  if (!verifySignature(req)) {
    return res.status(401).send("invalid signature");
  }
  res.status(200).end(); // LINE には即 200 を返す

  const events = req.body.events || [];
  for (const ev of events) {
    if (ev.type !== "message" || ev.message.type !== "text") continue;
    const userId = ev.source.userId || "anon";
    try {
      const reply = await generateReply(userId, ev.message.text);
      await replyToLine(ev.replyToken, reply);
    } catch (err) {
      console.error("error:", err);
      await replyToLine(
        ev.replyToken,
        "ごめんね、ちょっと今手が離せないみたい。少し待ってからまた話しかけとくれ。"
      );
    }
  }
});

app.get("/", (_req, res) => res.send("裏ママAI MVP is running."));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`裏ママAI MVP listening on :${PORT}`));
