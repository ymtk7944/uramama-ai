// ローカルで裏ママの会話を試すCLI（LINE不要）
// 使い方： GEMINI_API_KEY=xxx npm run tryout

const readline = require("readline");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { buildSystemPrompt } = require("./system_prompt");

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

console.log("─".repeat(50));
console.log("裏ママAI（仮）ローカルテスト  ※終了は Ctrl+C");
console.log("─".repeat(50));

rl.question("\nあんたの名前は？（Enterでスキップ） > ", (name) => {
  const userName = name.trim() || null;
  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: buildSystemPrompt(userName),
  });
  const chat = model.startChat({ history: [] });

  if (userName) console.log(`\n裏ママ > ${userName}、よく来たね。何があったの？`);

  function ask() {
    rl.question("\nあんた > ", async (text) => {
      if (!text.trim()) return ask();
      try {
        const result = await chat.sendMessage(text);
        const reply = result.response.text().trim();
        console.log(`\n裏ママ > ${reply}`);
      } catch (err) {
        console.error("エラー:", err.message);
      }
      ask();
    });
  }

  ask();
});
