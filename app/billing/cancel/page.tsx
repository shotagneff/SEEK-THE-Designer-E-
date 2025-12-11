"use client";

import Link from "next/link";

export default function BillingCancelPage() {
  return (
    <main style={{ maxWidth: 600, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        決済がキャンセルされました
      </h1>
      <p style={{ marginBottom: 16 }}>
        今回の決済は完了していません。必要であれば、もう一度プラン選択画面からお申し込みいただけます。
      </p>
      <div style={{ display: "flex", gap: 12 }}>
        <Link
          href="/billing"
          style={{
            padding: "8px 12px",
            backgroundColor: "black",
            color: "white",
            textDecoration: "none",
          }}
        >
          プラン画面へ戻る
        </Link>
        <Link
          href="/dashboard"
          style={{
            padding: "8px 12px",
            border: "1px solid #ccc",
            textDecoration: "none",
            color: "black",
          }}
        >
          ダッシュボードへ
        </Link>
      </div>
    </main>
  );
}
