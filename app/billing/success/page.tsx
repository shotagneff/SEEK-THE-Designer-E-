"use client";

import Link from "next/link";

export default function BillingSuccessPage() {
  return (
    <main style={{ maxWidth: 600, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        決済が完了しました
      </h1>
      <p style={{ marginBottom: 16 }}>
        ご登録ありがとうございます。サブスクリプションが有効になると、解放済みのフェーズから学習を開始できます。
      </p>
      <ul style={{ paddingLeft: 18, fontSize: 14, marginBottom: 24 }}>
        <li>ダッシュボードから学習を開始できます。</li>
        <li>決済内容は Stripe のテストモードで処理されています。</li>
      </ul>
      <div style={{ display: "flex", gap: 12 }}>
        <Link
          href="/dashboard"
          style={{
            padding: "8px 12px",
            backgroundColor: "black",
            color: "white",
            textDecoration: "none",
          }}
        >
          ダッシュボードへ戻る
        </Link>
        <Link
          href="/billing"
          style={{
            padding: "8px 12px",
            border: "1px solid #ccc",
            textDecoration: "none",
            color: "black",
          }}
        >
          プラン画面へ
        </Link>
      </div>
    </main>
  );
}
