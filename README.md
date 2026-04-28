# ToDo

シンプルなToDo管理アプリ（Next.js App Router + TypeScript）。

## 機能

- タスクの追加
- 完了チェック
- 削除

データは `localStorage` に保存されます（サーバー不要）。

## 開発

```bash
npm install
npm run dev
```

`http://localhost:3000` を開く。

## Vercelへのデプロイ

1. このリポジトリをGitHubにpush
2. [vercel.com](https://vercel.com) で「New Project」→ リポジトリを選択
3. デフォルト設定のままDeploy

追加の環境変数や設定は不要です。
