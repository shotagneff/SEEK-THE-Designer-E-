"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabaseClient";

type Role = "student" | "teacher" | "admin";

type Phase = {
  id: string;
  title: string;
  description: string | null;
  order: number;
  unlock_after_days: number;
};

type PhaseWithStatus = Phase & {
  status: "locked" | "available" | "completed";
  unlockAfterDays: number;
  elapsedDays: number | null;
};

export default function DashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [phases, setPhases] = useState<PhaseWithStatus[]>([]);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(
    null
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [planId, setPlanId] = useState<string | null>(null);
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);

  const activeAssignments = [
    {
      id: "1",
      title: "UIデザイン基礎：最終課題",
      course: "UIデザイン基礎",
      deadlineLabel: "締め切り: あと3日",
      deadlineColor: "#ef4444",
    },
    {
      id: "2",
      title: "UXリサーチ入門：中間課題",
      course: "UXリサーチ入門",
      deadlineLabel: "締め切り: あと7日",
      deadlineColor: "#f97316",
    },
  ];

  const submittedAssignments = [
    {
      id: "3",
      title: "UIデザイン基礎：課題3",
      course: "ワイヤーフレーム作成",
      statusLabel: "返却済み",
      statusColor: "#16a34a",
      linkLabel: "フィードバックを見る",
    },
    {
      id: "4",
      title: "UXリサーチ入門：課題1",
      course: "リサーチ計画の作成",
      statusLabel: "添削中",
      statusColor: "#f59e0b",
      linkLabel: "ステータスを確認",
    },
  ];

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("email, role, plan")
        .eq("id", user.id)
        .maybeSingle();

      setEmail(profile?.email ?? user.email ?? null);
      setRole((profile?.role as Role | null) ?? "student");
      setCurrentPlan((profile?.plan as string) ?? null);

      const { data: subscription } = await supabase
        .from("subscriptions")
        .select("status, started_at, plan_id")
        .eq("user_id", user.id)
        .maybeSingle();

      const isActive = subscription?.status === "active";
      setSubscriptionStatus(subscription?.status ?? null);
      setPlanId((subscription?.plan_id as string | null) ?? null);
      const startedAt = subscription?.started_at
        ? new Date(subscription.started_at)
        : null;

      let elapsedDays: number | null = null;
      if (startedAt) {
        const now = new Date();
        const diffMs = now.getTime() - startedAt.getTime();
        elapsedDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      }

      const { data: phaseData } = await supabase
        .from("sections")
        .select("id, title, description, order_index, unlock_after_days")
        .order("order_index", { ascending: true });

      const basePhases: Phase[] = (phaseData ?? []).map((row: any) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        order: row.order_index,
        unlock_after_days: row.unlock_after_days,
      }));

      const phasesWithStatus: PhaseWithStatus[] = basePhases.map((p) => {
        let status: "locked" | "available" | "completed" = "locked";

        if (!isActive) {
          status = "locked";
        } else if (elapsedDays != null) {
          const timeUnlocked = elapsedDays >= p.unlock_after_days;
          status = timeUnlocked ? "available" : "locked";
        }

        return {
          ...p,
          status,
          unlockAfterDays: p.unlock_after_days,
          elapsedDays,
        };
      });

      setPhases(phasesWithStatus);
      setLoading(false);
    };

    load();
  }, [router]);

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

  const courseProgress = [
    {
      id: "cp1",
      label: "UIデザイン基礎",
      tag: "palette",
      color: "#fb7185",
      bg: "#fef2f2",
      percent: 75,
    },
    {
      id: "cp2",
      label: "UXリサーチ入門",
      tag: "code",
      color: "#3b82f6",
      bg: "#eff6ff",
      percent: 40,
    },
  ];

  return (
    <>
      <main
        style={{
          minHeight: "100vh",
          backgroundColor: "#f3f4f6",
          padding: "24px 16px",
        }}
      >
        <div className="layout-main">
          {/* 左サイドバー（PC向け） */}
          <div className="sidebar-desktop">
            <Sidebar active="dashboard" />
          </div>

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
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <h1
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                  }}
                >
                  ダッシュボード
                </h1>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                {/* ハンバーガーメニュー（スマホ用） */}
                <button
                  className="sidebar-mobile-toggle"
                  style={{
                    justifyContent: "center",
                    alignItems: "center",
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    backgroundColor: "#fff",
                    border: "none",
                    cursor: "pointer",
                  }}
                  onClick={() => setIsSidebarOpen(true)}
                  aria-label="メニューを開く"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                </button>

                {/* 現在のプラン + プロフィール */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  {currentPlan && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-end",
                        gap: 4,
                        fontSize: 11,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            color: "#6b7280",
                          }}
                        >
                          現在のプラン
                        </span>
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
                      </div>

                      {currentPlan === "free" && (
                        <Link
                          href="/billing"
                          style={{
                            textDecoration: "none",
                            padding: "4px 10px",
                            borderRadius: 999,
                            border: "1px solid #2563eb",
                            color: "#2563eb",
                            fontSize: 11,
                            fontWeight: 500,
                            backgroundColor: "white",
                          }}
                        >
                          プランをアップグレード
                        </Link>
                      )}

                      {currentPlan === "paid" && (
                        <Link
                          href="/billing"
                          style={{
                            textDecoration: "none",
                            padding: "4px 10px",
                            borderRadius: 999,
                            border: "1px solid #e5e7eb",
                            color: "#374151",
                            fontSize: 11,
                            fontWeight: 500,
                            backgroundColor: "white",
                          }}
                        >
                          料金プランを確認
                        </Link>
                      )}
                    </div>
                  )}

                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: "999px",
                      background:
                        "linear-gradient(135deg, #f97316, #ec4899, #6366f1)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  >
                    {email ? email[0]?.toUpperCase() : "S"}
                  </div>
                </div>
              </div>
            </header>

            {/* プラン状況の案内カード */}
            <section
              style={{
                marginBottom: 12,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {currentPlan === "free" || subscriptionStatus !== "active" ? (
                <div
                  style={{
                    backgroundColor: "#eff6ff",
                    borderRadius: 14,
                    padding: 12,
                    border: "1px solid #bfdbfe",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      color: "#1e3a8a",
                    }}
                  >
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>
                      現在は無料版でご利用中です
                    </div>
                    <div>
                      一部のセクションや機能がロックされています。有料プランにアップグレードすると、すべての学習コンテンツにアクセスできます。
                    </div>
                  </div>
                  <Link
                    href="/billing"
                    style={{
                      whiteSpace: "nowrap",
                      padding: "6px 12px",
                      borderRadius: 999,
                      border: "none",
                      background:
                        "linear-gradient(90deg, #2563eb, #4f46e5)",
                      color: "white",
                      fontSize: 12,
                      fontWeight: 600,
                      textDecoration: "none",
                    }}
                  >
                    プランを確認する
                  </Link>
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: "#fefce8",
                    borderRadius: 14,
                    padding: 12,
                    border: "1px solid #facc15",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    fontSize: 12,
                    color: "#78350f",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>
                      次のステップ：より実践的なサポートへ
                    </div>
                    <div>
                      学習が進んできた方には、プロと一緒に進めるコンサルティングプランもご用意しています。必要になったタイミングでいつでも相談できます。
                    </div>
                  </div>
                  <Link
                    href="/billing"
                    style={{
                      whiteSpace: "nowrap",
                      padding: "6px 10px",
                      borderRadius: 999,
                      border: "1px solid #facc15",
                      backgroundColor: "white",
                      color: "#92400e",
                      fontSize: 11,
                      fontWeight: 500,
                      textDecoration: "none",
                    }}
                  >
                    料金プランを見る
                  </Link>
                </div>
              )}
            </section>

            {/* メインコンテンツ: 上部2カラム + 下部セクション一覧 */}
            <div
              style={{
                display: "flex",
                gap: 16,
                alignItems: "flex-start",
              }}
            >
              {/* 左カラム */}
              <div
                style={{
                  flex: 2,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {/* 学習の概要 */}
                <section
                  style={{
                    backgroundColor: "white",
                    borderRadius: 16,
                    padding: 16,
                    boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 12,
                    }}
                  >
                    <h2
                      style={{
                        fontSize: 18,
                        fontWeight: 700,
                      }}
                    >
                      学習の概要
                    </h2>
                    {phases.length > 0 && (
                      <span
                        style={{
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        全 {phases.length} セクション
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        background:
                          "radial-gradient(circle at top left, #e0f2fe, #eff6ff)",
                        border: "1px solid #dbeafe",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          color: "#1d4ed8",
                          marginBottom: 4,
                        }}
                      >
                        解放済みセクション
                      </div>
                      <div
                        style={{
                          fontSize: 20,
                          fontWeight: 700,
                        }}
                      >
                        {phases.filter((p) => p.status !== "locked").length} / {" "}
                        {phases.length || 0}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        background:
                          "radial-gradient(circle at top left, #fef3c7, #fffbeb)",
                        border: "1px solid #fde68a",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          color: "#92400e",
                          marginBottom: 4,
                        }}
                      >
                        次に学習する
                      </div>
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        {phases.find((p) => p.status === "available")?.title ||
                          "解放待ちのセクション"}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        background:
                          "radial-gradient(circle at top left, #dcfce7, #ecfdf3)",
                        border: "1px solid #bbf7d0",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          color: "#166534",
                          marginBottom: 4,
                        }}
                      >
                        ステータス
                      </div>
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        {subscriptionStatus === "active"
                          ? "受講中"
                          : "プラン未契約 / 期限切れ"}
                      </div>
                    </div>
                  </div>
                </section>

                {/* 次に学習する + マイポートフォリオ */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 2.2fr) minmax(0, 1.3fr)",
                    gap: 14,
                    alignItems: "stretch",
                  }}
                >
                  {/* 次に学習する */}
                  <section
                    style={{
                      backgroundColor: "white",
                      borderRadius: 18,
                      padding: 20,
                      boxShadow: "0 16px 40px rgba(15,23,42,0.10)",
                      minHeight: 160,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            color: "#6b7280",
                            marginBottom: 2,
                          }}
                        >
                          NEXT TO LEARN
                        </div>
                        <h2
                          style={{
                            fontSize: 18,
                            fontWeight: 700,
                          }}
                        >
                          次に学習するセクション
                        </h2>
                      </div>
                    </div>

                    {phases.length === 0 ? (
                      <p
                        style={{
                          fontSize: 13,
                          color: "#6b7280",
                        }}
                      >
                        まだセクションが登録されていません。
                      </p>
                    ) : (
                      (() => {
                        const target =
                          phases.find((p) => p.status === "available") ||
                          phases[0];
                        return (
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "stretch",
                              gap: 16,
                            }}
                          >
                            <div
                              style={{
                                flex: 1,
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "center",
                              }}
                            >
                              <div
                                style={{
                                  fontSize: 13,
                                  color: "#6b7280",
                                  marginBottom: 4,
                                }}
                              >
                                セクション{target.order}
                              </div>
                              <div
                                style={{
                                  fontSize: 16,
                                  fontWeight: 600,
                                  marginBottom: 4,
                                }}
                              >
                                {target.title}
                              </div>
                              {target.description && (
                                <div
                                  style={{
                                    fontSize: 13,
                                    color: "#4b5563",
                                  }}
                                >
                                  {target.description}
                                </div>
                              )}
                            </div>

                            <Link
                              href="/sections"
                              style={{
                                fontSize: 13,
                                textDecoration: "none",
                                padding: "10px 18px",
                                borderRadius: 999,
                                border: "none",
                                background:
                                  "linear-gradient(90deg, #2563eb, #4f46e5)",
                                color: "white",
                                fontWeight: 600,
                                alignSelf: "center",
                                whiteSpace: "nowrap",
                              }}
                            >
                              セクションを開く
                            </Link>
                          </div>
                        );
                      })()
                    )}
                  </section>

                  {/* マイポートフォリオ */}
                  <section
                    style={{
                      position: "relative",
                      borderRadius: 16,
                      overflow: "hidden",
                      boxShadow: "0 10px 30px rgba(15,23,42,0.12)",
                      background:
                        "radial-gradient(circle at top left, #0f172a, #111827)",
                      color: "white",
                      padding: 16,
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        zIndex: 1,
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          color: "#a5b4fc",
                          letterSpacing: 1,
                        }}
                      >
                        MY PORTFOLIO
                      </div>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                        }}
                      >
                        コンセプトが伝わるポートフォリオを育てよう
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "#e5e7eb",
                        }}
                      >
                        いま学んでいるセクションのアウトプットを、一つのポートフォリオストーリーとして整理していきます。
                      </div>
                      <Link
                        href="/portfolio"
                        style={{
                          marginTop: 6,
                          alignSelf: "flex-start",
                          padding: "6px 12px",
                          borderRadius: 999,
                          border: "1px solid rgba(191,219,254,0.5)",
                          backgroundColor: "rgba(15,23,42,0.8)",
                          color: "#bfdbfe",
                          fontSize: 11,
                          cursor: "pointer",
                          textDecoration: "none",
                        }}
                      >
                        マイポートフォリオ・成長記録を開く
                      </Link>
                    </div>
                  </section>
                </div>
              </div>

              {/* 右カラム: コース進捗 + 課題 */}
              <div
                style={{
                  flex: 1.3,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {/* コース進捗 */}
                <section
                  style={{
                    backgroundColor: "white",
                    borderRadius: 16,
                    padding: 16,
                    boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 10,
                    }}
                  >
                    <h2
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                      }}
                    >
                      コース進捗
                    </h2>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    {courseProgress.map((c) => (
                      <div key={c.id}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 4,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                            }}
                          >
                            {c.label}
                          </div>
                          <span
                            style={{
                              fontSize: 11,
                              padding: "2px 8px",
                              borderRadius: 999,
                              backgroundColor: c.bg,
                              color: c.color,
                              border: `1px solid ${c.color}20`,
                            }}
                          >
                            {c.tag === "palette" ? "デザイン" : "リサーチ"}
                          </span>
                        </div>
                        <div
                          style={{
                            width: "100%",
                            height: 6,
                            borderRadius: 999,
                            backgroundColor: "#e5e7eb",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${c.percent}%`,
                              height: "100%",
                              background: `linear-gradient(90deg, ${c.color}, ${c.color}90)` ,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 課題 */}
                <section
                  style={{
                    backgroundColor: "white",
                    borderRadius: 16,
                    padding: 16,
                    boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
                  }}
                >
                  <h2
                    style={{
                      fontSize: 15,
                      fontWeight: 700,
                      marginBottom: 8,
                    }}
                  >
                    課題
                  </h2>

                  <div
                    style={{
                      fontSize: 11,
                      color: "#6b7280",
                      marginBottom: 6,
                    }}
                  >
                    進行中の課題と、提出済みの課題のステータスを確認できます。
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {/* 進行中 */}
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          marginBottom: 4,
                        }}
                      >
                        進行中の課題
                      </div>
                      {activeAssignments.map((a) => (
                        <div
                          key={a.id}
                          style={{
                            padding: 8,
                            borderRadius: 10,
                            border: "1px solid #e5e7eb",
                            marginBottom: 4,
                            backgroundColor: "#f9fafb",
                          }}
                        >
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                            }}
                          >
                            {a.title}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: "#6b7280",
                              marginBottom: 4,
                            }}
                          >
                            {a.course}
                          </div>
                          <span
                            style={{
                              fontSize: 11,
                              padding: "2px 8px",
                              borderRadius: 999,
                              backgroundColor: "#fef2f2",
                              color: a.deadlineColor,
                            }}
                          >
                            {a.deadlineLabel}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* 提出済み */}
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          marginBottom: 4,
                        }}
                      >
                        提出済みの課題
                      </div>
                      <p
                        style={{
                          fontSize: 11,
                          color: "#6b7280",
                          margin: 0,
                        }}
                      >
                        提出済みの課題やフィードバックの一覧は、
                        <Link
                          href="/portfolio"
                          style={{
                            color: "#2563eb",
                            textDecoration: "underline",
                            marginLeft: 2,
                          }}
                        >
                          マイポートフォリオ・成長記録
                        </Link>
                        から確認できます。（ダミー）
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            {/* 下部のセクション一覧は非表示にしました */}

          </div>
        </div>
      </main>

      {/* モバイル用サイドバーオーバーレイ */}
      {isSidebarOpen && (
        <div
          className="sidebar-mobile-overlay"
          onClick={() => setIsSidebarOpen(false)}
        >
          <div
            className="sidebar-mobile-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar active="dashboard" />
          </div>
        </div>
      )}
    </>
  );
}