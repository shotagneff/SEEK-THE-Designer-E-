"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { Sidebar } from "@/components/Sidebar";

export default function BillingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState<"basic" | "pro" | null>(null);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      setUserId(user.id);
      setEmail(user.email ?? null);
      setLoading(false);
    };

    load();
  }, [router]);

  const startCheckout = async (planId: "basic" | "pro") => {
    if (!userId) return;
    setError(null);
    setRedirecting(planId);

    try {
      const res = await fetch("/api/billing/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, userId, email }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "API error");
      }

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("URL not returned");
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "チェックアウトの開始に失敗しました");
      setRedirecting(null);
    }
  };

  if (loading) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f5f5f7",
          padding: 16,
        }}
      >
        <div
          style={{
            padding: "16px 24px",
            borderRadius: 8,
            backgroundColor: "white",
            boxShadow: "0 8px 24px rgba(15,23,42,0.06)",
            fontSize: 14,
          }}
        >
          読み込み中...
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#f3f4f6",
        padding: "24px 16px",
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          display: "flex",
          gap: 24,
        }}
      >
        {/* 左サイドバー */}
        <Sidebar active="billing" />

        {/* 右側メイン */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {/* ヘッダー */}
          <header
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 4,
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                プラン / お支払い
              </h1>
              {email && (
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: "#6b7280",
                  }}
                >
                  ログイン中のメールアドレス: {email}
                </p>
              )}
            </div>
          </header>

          {error && (
            <div
              style={{
                backgroundColor: "#fef2f2",
                borderRadius: 12,
                padding: 10,
                border: "1px solid #fecaca",
                fontSize: 12,
                color: "#b91c1c",
              }}
            >
              {error}
            </div>
          )}

          {/* プランカード */}
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
              gap: 16,
            }}
          >
            {/* ベーシックプラン */}
            <div
              style={{
                backgroundColor: "white",
                borderRadius: 16,
                padding: 16,
                boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
                border: "1px solid #e5e7eb",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                }}
              >
                ベーシックプラン
              </div>
              <h2
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                ベーシックコース
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: "#4b5563",
                }}
              >
                基本的なレッスンを段階的に学ぶ、はじめての方向けプラン。（ダミー）
              </p>
              <div
                style={{
                  marginTop: 4,
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                ￥3,000/月
              </div>
              <button
                onClick={() => startCheckout("basic")}
                disabled={redirecting !== null}
                style={{
                  marginTop: 8,
                  padding: "8px 12px",
                  borderRadius: 999,
                  border: "none",
                  background:
                    "linear-gradient(90deg, #2563eb, #4f46e5)",
                  color: "white",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: redirecting ? "not-allowed" : "pointer",
                }}
              >
                {redirecting === "basic"
                  ? "Stripeにリダイレクト中..."
                  : "ベーシックコースに申し込む"}
              </button>
            </div>

            {/* プロプラン */}
            <div
              style={{
                backgroundColor: "white",
                borderRadius: 16,
                padding: 16,
                boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
                border: "2px solid #4f46e5",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  color: "#4f46e5",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                人気
                <span
                  style={{
                    fontSize: 10,
                    padding: "2px 6px",
                    borderRadius: 999,
                    backgroundColor: "#eef2ff",
                    color: "#4f46e5",
                  }}
                >
                  おすすめ
                </span>
              </div>
              <h2
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                プロコース
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: "#4b5563",
                }}
              >
                実務を意識した課題とフィードバックが含まれる、より本格的なプラン。（ダミー）
              </p>
              <div
                style={{
                  marginTop: 4,
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                ￥6,000/月
              </div>
              <button
                onClick={() => startCheckout("pro")}
                disabled={redirecting !== null}
                style={{
                  marginTop: 8,
                  padding: "8px 12px",
                  borderRadius: 999,
                  border: "none",
                  background:
                    "linear-gradient(90deg, #4f46e5, #6366f1)",
                  color: "white",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: redirecting ? "not-allowed" : "pointer",
                }}
              >
                {redirecting === "pro"
                  ? "Stripeにリダイレクト中..."
                  : "プロコースに申し込む"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
