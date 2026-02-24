# 残業代計算ツール

労働時間・残業代を簡単に計算できるWebアプリです。時間外労働・深夜労働・休日労働の割増賃金を自動算出し、AIによる解説機能とURLシェア機能を備えています。

## 機能

- **基礎時給の自動算出**: 基本給 ÷ 所定労働時間
- **各種割増賃金の計算**:
  - 時間外割増賃金（デフォルト25%）
  - 深夜割増賃金（22時〜5時、デフォルト25%）
  - 休日割増賃金（デフォルト35%）
- **AI解説機能**: 計算結果をAIが分かりやすく解説
  - 「簡単に解説」: 簡潔な説明
  - 「詳しく解説」: 法的背景を含む詳細説明
- **URLシェア機能**: 入力内容をURLパラメータとして保存・共有

## セットアップ

### 1. リポジトリのクローン

```bash
git clone <repository-url>
cd zangyoudai-keisan
```

### 2. 依存関係のインストール

```bash
npm install
```

### 3. 環境変数の設定

`.env.local.example` をコピーして `.env.local` を作成し、APIキーを設定します。

```bash
cp .env.local.example .env.local
```

`.env.local` を編集:

```
ANTHROPIC_API_KEY=your_api_key_here
```

> **APIキーの取得**: [Anthropic Console](https://console.anthropic.com/) でAPIキーを発行してください。

### 4. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

## Vercelへのデプロイ

### 1. Vercel CLIを使用する場合

```bash
npm install -g vercel
vercel
```

### 2. Vercel ダッシュボードを使用する場合

1. [vercel.com](https://vercel.com) にログイン
2. 「New Project」からリポジトリをインポート
3. **Environment Variables** に `ANTHROPIC_API_KEY` を設定:
   - Name: `ANTHROPIC_API_KEY`
   - Value: AnthropicのAPIキー
4. 「Deploy」をクリック

### 環境変数の設定（Vercel）

| 変数名 | 説明 | 必須 |
|--------|------|------|
| `ANTHROPIC_API_KEY` | Anthropic APIキー | はい |

> **重要**: `ANTHROPIC_API_KEY` はサーバーサイド専用の環境変数です。`NEXT_PUBLIC_` プレフィックスを付けないでください。

## 技術スタック

- **フロントエンド**: Next.js 14 (App Router) + React + TypeScript
- **スタイリング**: Tailwind CSS
- **AI**: Claude API (Haiku / Sonnet)
- **デプロイ**: Vercel

## プロジェクト構成

```
/
├── app/
│   ├── page.tsx              # メインページ
│   ├── layout.tsx            # レイアウト
│   ├── globals.css           # グローバルスタイル
│   └── api/
│       └── explain/
│           └── route.ts      # AI解説APIエンドポイント
├── components/
│   └── Calculator.tsx        # 計算ツールコンポーネント
├── vercel.json               # Vercel設定
├── .env.local.example        # 環境変数サンプル
└── README.md
```

## 注意事項

- 本ツールの計算結果はあくまでも参考値です。実際の賃金計算は労働契約・就業規則に従ってください。
- 時間外労働の割増率は法定最低25%です（月60時間超は50%）。
- 深夜割増（22時〜5時）は25%以上が義務付けられています。
- 法定休日（週1日）の労働は35%以上の割増が必要です。
