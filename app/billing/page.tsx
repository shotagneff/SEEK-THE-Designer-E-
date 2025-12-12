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
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);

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

      // 現在のプランを取得
      const { data: profile } = await supabase
        .from("profiles")
        .select("plan")
        .eq("id", user.id)
        .maybeSingle();

      setCurrentPlan((profile?.plan as string) ?? null);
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
              {currentPlan && (
                <p
                  style={{
                    margin: 0,
                    marginTop: 4,
                    fontSize: 12,
                    color: "#4b5563",
                  }}
                >
                  現在のプラン: {" "}
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 999,
                      backgroundColor: "#e5e7eb",
                      fontSize: 11,
                    }}
                  >
                    {currentPlan === "free"
                      ? "無料プラン"
                      : currentPlan === "paid"
                      ? "有料プラン"
                      : "プラン未設定"}
                  </span>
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
              backgroundColor: "#f9fafb",
              borderRadius: 24,
              padding: 20,
              boxShadow: "0 18px 50px rgba(15,23,42,0.12)",
            }}
          >
            <h2
              style={{
                fontSize: 20,
                fontWeight: 700,
                textAlign: "center",
                marginTop: 0,
                marginBottom: 12,
              }}
            >
              料金プラン一覧
            </h2>
            <p
              style={{
                fontSize: 12,
                color: "#6b7280",
                textAlign: "center",
                marginTop: 0,
                marginBottom: 18,
              }}
            >
              AI時代の学習体験を提供する「SEEK THE Designer」の料金プランです。表示価格はすべて税込です。
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                gap: 16,
                marginBottom: 12,
              }}
            >
              {/* 無料プラン */}
              <div
                  style={{
                    backgroundColor: "white",
                    borderRadius: 16,
                    padding: 16,
                    boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
                    border: "1px solid #e5e7eb",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#111827",
                      marginBottom: 4,
                    }}
                  >
                    無料プラン
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 11,
                      color: "#6b7280",
                    }}
                  >
                    初めての方に最適な、基本コンテンツだけを試せるプランです。
                  </p>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 22,
                      fontWeight: 800,
                      color: "#111827",
                    }}
                  >
                    無料
                  </div>
                  <ul
                    style={{
                      listStyle: "none",
                      padding: 0,
                      margin: "8px 0 0",
                      fontSize: 11,
                      color: "#4b5563",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <li>・基本コンテンツの一部にアクセス</li>
                    <li>・期間限定のお試し</li>
                    <li>・質問はコミュニティ内のみ</li>
                  </ul>
                  <button
                    type="button"
                    style={{
                      marginTop: "auto",
                      padding: "8px 12px",
                      borderRadius: 999,
                      border: "1px solid #e5e7eb",
                      backgroundColor: "white",
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    無料で始める
                  </button>
                </div>

              {/* スタンダードプラン（basic に紐付け） */}
              <div
                  style={{
                    backgroundColor: "#eff6ff",
                    borderRadius: 18,
                    padding: 18,
                    boxShadow: "0 16px 40px rgba(37,99,235,0.25)",
                    border: "2px solid #2563eb",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 10,
                      right: 12,
                      fontSize: 10,
                      padding: "2px 8px",
                      borderRadius: 999,
                      backgroundColor: "#1d4ed8",
                      color: "white",
                    }}
                  >
                    一番人気
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#1d4ed8",
                    }}
                  >
                    スタンダードプラン
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 11,
                      color: "#1f2937",
                    }}
                  >
                    バランスの良い標準プラン。主要コンテンツと添削サポートが含まれます。
                  </p>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 12,
                      color: "#4b5563",
                    }}
                  >
                    月額
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 800,
                      color: "#111827",
                    }}
                  >
                    ￥9,800
                  </div>
                  <ul
                    style={{
                      listStyle: "none",
                      padding: 0,
                      margin: "8px 0 0",
                      fontSize: 11,
                      color: "#374151",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <li>・全ての学習コンテンツにアクセス</li>
                    <li>・月数回のグループセッション</li>
                    <li>・ポートフォリオ添削</li>
                    <li>・限定セミナー参加</li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => startCheckout("basic")}
                    disabled={redirecting !== null}
                    style={{
                      marginTop: "auto",
                      padding: "9px 14px",
                      borderRadius: 999,
                      border: "none",
                      background:
                        "linear-gradient(90deg, #2563eb, #4f46e5)",
                      color: "white",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: redirecting ? "not-allowed" : "pointer",
                    }}
                  >
                    {redirecting === "basic"
                      ? "Stripeにリダイレクト中..."
                      : "スタンダードプランを選ぶ"}
                  </button>
                </div>

              {/* スピードプラン（pro に紐付け） */}
              <div
                style={{
                  backgroundColor: "#fffbeb",
                  borderRadius: 16,
                  padding: 16,
                  boxShadow: "0 12px 36px rgba(180,83,9,0.25)",
                  border: "1px solid #fbbf24",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 10,
                    right: 12,
                    fontSize: 10,
                    padding: "2px 8px",
                    borderRadius: 999,
                    backgroundColor: "#fbbf24",
                    color: "#78350f",
                  }}
                >
                  期間集中
                </div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#92400e",
                  }}
                >
                  スピードプラン
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 11,
                    color: "#78350f",
                  }}
                >
                  短期間で一気にレベルアップしたい方向けの集中プランです。
                </p>
                <div
                  style={{
                    marginTop: 10,
                    fontSize: 12,
                    color: "#92400e",
                  }}
                >
                  一括（税込）
                </div>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    color: "#92400e",
                  }}
                >
                  ￥75,000
                </div>
                <ul
                  style={{
                    listStyle: "none",
                    padding: 0,
                    margin: "8px 0 0",
                    fontSize: 11,
                    color: "#78350f",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <li>・全コンテンツ閲覧</li>
                  <li>・週次の個別メンタリング</li>
                  <li>・短期集中カリキュラム</li>
                </ul>
                <button
                  type="button"
                  onClick={() => startCheckout("pro")}
                  disabled={redirecting !== null}
                  style={{
                    marginTop: "auto",
                    padding: "9px 14px",
                    borderRadius: 999,
                    border: "none",
                    background:
                      "linear-gradient(90deg, #f59e0b, #f97316)",
                    color: "white",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: redirecting ? "not-allowed" : "pointer",
                  }}
                >
                  {redirecting === "pro"
                    ? "Stripeにリダイレクト中..."
                    : "スピードプランを選ぶ"}
                </button>
              </div>

              {/* コンサルティングプラン */}
              <div
                style={{
                  backgroundColor: "#fffbeb",
                  borderRadius: 16,
                  padding: 16,
                  boxShadow: "0 12px 36px rgba(146,64,14,0.25)",
                  border: "1px solid #fed7aa",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#92400e",
                  }}
                >
                  コンサルティングプラン
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 11,
                    color: "#7c2d12",
                  }}
                >
                  プロに伴走してほしい方向け。個別相談やプロジェクト単位のサポートを想定しています。
                </p>
                <div
                  style={{
                    marginTop: 10,
                    fontSize: 12,
                    color: "#92400e",
                  }}
                >
                  料金はお問い合わせください（内容に応じて個別お見積り）
                </div>
                <ul
                  style={{
                    listStyle: "none",
                    padding: 0,
                    margin: "8px 0 0",
                    fontSize: 11,
                    color: "#7c2d12",
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <li>・個別プロジェクトの設計支援</li>
                  <li>・24時間以内の質問回答</li>
                  <li>・特別イベント招待</li>
                </ul>
                <button
                  type="button"
                  style={{
                    marginTop: "auto",
                    padding: "8px 12px",
                    borderRadius: 999,
                    border: "1px solid #fed7aa",
                    backgroundColor: "white",
                    fontSize: 12,
                    color: "#7c2d12",
                    cursor: "pointer",
                  }}
                >
                  お問い合わせ・申し込む
                </button>
              </div>
            </div>

            {/* ご利用にあたっての注意書き */}
            <div
              style={{
                marginTop: 16,
                marginBottom: 8,
                fontSize: 11,
                color: "#4b5563",
              }}
            >
              <p
                style={{
                  margin: 0,
                }}
              >
                ・表示価格はすべて税込です。
              </p>
              <p
                style={{
                  margin: "4px 0 0",
                }}
              >
                ・いつでも解約可能ですが、解約手続き完了時点でコンテンツへのアクセスは停止します（残り期間の日割り返金はありません）。
              </p>
            </div>

            {/* 比較テーブル（ダミー） */}
            <div
              style={{
                marginTop: 16,
                backgroundColor: "white",
                borderRadius: 16,
                padding: 12,
                border: "1px solid #e5e7eb",
              }}
            >
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  marginTop: 0,
                  marginBottom: 8,
                }}
              >
                機能比較テーブル（ダミー）
              </h3>
              <div
                style={{
                  overflowX: "auto",
                }}
              >
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: 11,
                  }}
                >
                  <thead>
                    <tr>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "6px 8px",
                          backgroundColor: "#f9fafb",
                          borderBottom: "1px solid #e5e7eb",
                        }}
                      >
                        機能
                      </th>
                      {[
                        "無料プラン",
                        "スタンダード",
                        "スピード",
                        "コンサル",
                      ].map((label) => (
                        <th
                          key={label}
                          style={{
                            textAlign: "center",
                            padding: "6px 8px",
                            backgroundColor: "#f9fafb",
                            borderBottom: "1px solid #e5e7eb",
                          }}
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {["基本コンテンツアクセス", "質問対応", "個別メンタリング"].map(
                      (feature, rowIndex) => (
                        <tr key={feature}>
                          <td
                            style={{
                              padding: "6px 8px",
                              borderBottom: "1px solid #f3f4f6",
                              fontWeight: 500,
                            }}
                          >
                            {feature}
                          </td>
                          {[0, 1, 2, 3].map((colIndex) => {
                            const isCheck =
                              rowIndex === 0
                                ? colIndex >= 0
                                : rowIndex === 1
                                ? colIndex >= 1
                                : colIndex >= 2;
                            return (
                              <td
                                key={colIndex}
                                style={{
                                  textAlign: "center",
                                  padding: "6px 8px",
                                  borderBottom: "1px solid #f3f4f6",
                                }}
                              >
                                {isCheck ? "✓" : "-"}
                              </td>
                            );
                          })}
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* よくある質問（簡易版） */}
          <section
            style={{
              marginTop: 16,
              backgroundColor: "white",
              borderRadius: 16,
              padding: 14,
              border: "1px solid #e5e7eb",
            }}
          >
            <h3
              style={{
                fontSize: 14,
                fontWeight: 700,
                marginTop: 0,
                marginBottom: 8,
              }}
            >
              お支払いに関するよくある質問
            </h3>
            <dl
              style={{
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: 8,
                fontSize: 12,
                color: "#374151",
              }}
            >
              <div>
                <dt
                  style={{
                    fontWeight: 600,
                    marginBottom: 2,
                  }}
                >
                  Q. いつ課金されますか？
                </dt>
                <dd style={{ margin: 0 }}>
                  A. お申し込み時点で初回決済が行われ、その後は各プランの請求サイクルに応じて自動決済されます。
                </dd>
              </div>

              <div>
                <dt
                  style={{
                    fontWeight: 600,
                    marginBottom: 2,
                  }}
                >
                  Q. 解約はどこからできますか？
                </dt>
                <dd style={{ margin: 0 }}>
                  A. ダッシュボード内の「プラン / お支払い」ページから、Stripe の管理画面へ移動して解約手続きを行えます。
                </dd>
              </div>

              <div>
                <dt
                  style={{
                    fontWeight: 600,
                    marginBottom: 2,
                  }}
                >
                  Q. 解約した場合、いつまで利用できますか？
                </dt>
                <dd style={{ margin: 0 }}>
                  A. 解約手続き完了時点でコンテンツへのアクセスは停止します。残り期間分の返金は行っておりません。
                </dd>
              </div>

              <div>
                <dt
                  style={{
                    fontWeight: 600,
                    marginBottom: 2,
                  }}
                >
                  Q. どのような支払い方法が使えますか？
                </dt>
                <dd style={{ margin: 0 }}>
                  A. Stripe を通じて、主要なクレジットカードおよびデビットカードでお支払いいただけます。
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
