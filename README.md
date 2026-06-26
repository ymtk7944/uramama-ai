# 裏ママAI（仮）MVP

夜職向けAIメンタルケアLINEボット。「銀座の大御所ママ」が全肯定で愚痴を聞く。
技術：LINE Messaging API × Claude API（claude-opus-4-8）／ 8 AI WORKS

> 本MVPはデータ解析・店舗向けダッシュボード・データ販売を**含みません**。
> 純粋なメンタルケア＋営業支援チャットのみです。

---

## ファイル構成

```
裏ママAI/
├── MVP仕様書.md          … スコープ・キャラ設定・安全設計
├── package.json
├── README.md（本ファイル）
└── src/
    ├── system_prompt.js  … 裏ママのキャラクター定義（ここを磨けば人格が変わる）
    ├── server.js         … LINE Webhook サーバー本体
    └── cli_test.js       … LINE不要のローカル会話テスト
```

---

## STEP 1：まずローカルで人格を試す（LINE不要）

```bash
cd 裏ママAI
npm install
ANTHROPIC_API_KEY=sk-ant-xxxx npm run tryout
```

ターミナル上で裏ママと会話できます。`src/system_prompt.js` を編集してトーンを調整。
**ここで納得いくキャラに仕上げてから LINE に繋ぐのが最短です。**

---

## STEP 2：LINE に接続する

1. [LINE Developers](https://developers.line.biz/) で
   Messaging API チャネルを作成
2. 「チャネルアクセストークン」と「チャネルシークレット」を取得
3. 環境変数を設定して起動：

```bash
export LINE_CHANNEL_ACCESS_TOKEN=xxxx
export LINE_CHANNEL_SECRET=xxxx
export ANTHROPIC_API_KEY=sk-ant-xxxx
npm start
```

4. 公開URL（Render / Railway 等にデプロイ、または ngrok）の
   `https://<your-domain>/webhook` を
   LINE の Webhook URL に設定
5. 自分のスマホで友だち追加してテスト

---

## 安全設計（実装済み）

- システムプロンプトで「全肯定／否定しない／法的・医療的助言はしない」を絶対ルール化
- 客の個人情報を復唱しない指示
- 深刻な相談には専門窓口を案内するガードレール
- 会話履歴はメモリ上に直近8往復のみ保持（解析・販売なし）

---

## 次フェーズ（要法務確認後）

- ストレス指数の可視化（本人のみが見る形）
- 店舗向けダッシュボード（B2B）※キャストの明確な同意設計が前提
- 詳細は `MVP仕様書.md` 参照
