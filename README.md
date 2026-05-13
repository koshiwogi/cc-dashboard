# cc-dashboard

Claude Code のセッション履歴をローカルで振り返るダッシュボードです。

`~/.claude/projects/` のファイルを直接読み込むため、外部への通信は一切ありません。

---

## 画面構成

**Timeline** — セッションを日付・プロジェクト別に一覧表示。期間フィルターと検索付き。

**Session Detail** — 会話ログの全文表示。前後のセッションへのナビゲーション付き。

**Stats** — アクティビティヒートマップとプロジェクト別セッション数。

---

## 必要な環境

- Node.js v18以上
- Claude Code を一度以上使用済み（`~/.claude/projects/` が存在すること）

---

## セットアップ

```bash
git clone https://github.com/あなたのユーザー名/cc-dashboard.git
cd cc-dashboard
npm install
```

---

## 起動方法

ターミナルを2つ開いて、それぞれ実行してください。

**ターミナル1 — サーバー**
```bash
npm run dev -w packages/server
```

**ターミナル2 — フロント**
```bash
npm run dev -w packages/client
```

ブラウザで `http://localhost:5173` を開いてください。

---

## 仕組み
ブラウザ (localhost:5174)
↓ fetch
Honoサーバー (localhost:3333)
↓ fs.readFileSync
~/.claude/projects/ のJSONLファイル

ブラウザは直接ローカルファイルを読めないため、Honoサーバーが仲介役として `~/.claude/` を読み取りAPIとして返します。外部サーバーへの通信は一切発生しません。

---

## 技術スタック

| 役割 | 技術 |
|------|------|
| サーバー | Hono + Node.js + TypeScript |
| フロント | Vite + TypeScript |
| DB | なし（JSONLファイルを直読み） |

---

## ディレクトリ構成
cc-dashboard/
├── package.json                  # workspaces設定
└── packages/
├── server/                   # Honoサーバー（port 3333）
│   └── src/
│       ├── index.ts          # エントリーポイント
│       ├── routes/
│       │   ├── sessions.ts   # GET /api/sessions
│       │   └── stats.ts      # GET /api/stats
│       └── lib/
│           ├── reader.ts     # ~/.claude/ 読み込みロジック
│           └── types.ts      # 型定義
└── client/                   # Viteフロント（port 5173）
└── src/
├── main.ts           # エントリーポイント
├── api.ts            # fetchラッパー
├── types.ts          # 型定義
├── utils.ts          # 日付・フォーマット
├── components/
│   ├── router.ts     # ページ遷移
│   └── sidebar.ts    # サイドバー
└── pages/
├── timeline.ts   # Timeline画面
├── detail.ts     # Session Detail画面
└── stats.ts      # Stats画面

---

## API

| メソッド | パス | 説明 |
|------|------|------|
| GET | `/api/status` | サーバー疎通確認 |
| GET | `/api/sessions?period=week\|month\|all&q=` | Timeline用セッション一覧 |
| GET | `/api/sessions/:projectId/:sessionId` | セッション詳細 |
| GET | `/api/stats?period=` | 統計データ |

---

## ライセンス

MIT
