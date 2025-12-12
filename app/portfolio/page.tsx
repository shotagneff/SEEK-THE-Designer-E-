"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { Sidebar } from "@/components/Sidebar";

export default function PortfolioPage() {
  const router = useRouter();

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingGoal, setSavingGoal] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [goalMessage, setGoalMessage] = useState<string | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [learningGoal, setLearningGoal] = useState("");
  const [editingGoal, setEditingGoal] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      setLoadingProfile(true);
      setProfileError(null);

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        setProfileError("プロフィール情報の取得に失敗しました。ログインし直してください。");
        setLoadingProfile(false);
        return;
      }

      setUserId(user.id);

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("name, learning_goal")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        setProfileError("プロフィール情報の取得に失敗しました。");
        setLoadingProfile(false);
        return;
      }

      setUserName((profile?.name as string) ?? null);
      setLearningGoal((profile?.learning_goal as string) ?? "");
      setLoadingProfile(false);
    };

    loadProfile();
  }, []);

  const timelineSections = Array.from({ length: 10 }).map((_, i) => {
    const index = i + 1;
    return {
      id: `section-${index}`,
      index,
      title: `セクション${index}: コンセプト形成ステップ${index}（ダミー）`,
      status: index <= 3 ? "completed" : index === 4 ? "in_progress" : ("locked" as const),
      description:
        "このセクションでは、あなたのコンセプト形成に必要な観点を一つずつ深堀りしていきます。（ダミー）",
      skills: ["UXリサーチ", "ペルソナ", "コンセプト設計"],
      conceptImpact:
        "ペルソナの視点からコンセプトの具体性を高めるきっかけとなったセクションです。（ダミー）",
    };
  });

  const submittedAssignments = [
    {
      id: "sa1",
      title: "UIデザイン基礎：最終課題（ダミー）",
      course: "UIデザイン基礎",
      statusLabel: "返却済み",
      statusColor: "#16a34a",
    },
    {
      id: "sa2",
      title: "UXリサーチ入門：課題1（ダミー）",
      course: "UXリサーチ入門",
      statusLabel: "添削中",
      statusColor: "#f59e0b",
    },
  ];

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      router.replace("/login");
    } catch (e) {
      console.error("Failed to logout", e);
    }
  };

  const stackedWorks = [
    {
      id: "w1",
      label: "セクション1 最終アウトプット",
      badge: "AI評価: コンセプトの具体性 A+",
    },
    {
      id: "w2",
      label: "セクション2 コンセプトシート",
      badge: "AI評価: 一貫性 B+",
    },
    {
      id: "w3",
      label: "セクション3 ワイヤーフレーム",
      badge: "AI評価: 情報設計 A-",
    },
  ];

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setSavingGoal(true);
    setProfileError(null);
    setGoalMessage(null);

    const trimmed = learningGoal.trim();

    const { error } = await supabase
      .from("profiles")
      .update({ learning_goal: trimmed.length > 0 ? trimmed : null })
      .eq("id", userId);

    if (error) {
      setProfileError(
        "学習目標の更新に失敗しました。時間をおいて再度お試しください。"
      );
    } else {
      setGoalMessage("学習目標を更新しました。");
    }

    setSavingGoal(false);
  };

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
        <Sidebar active="portfolio" />

        {/* メインコンテンツ */}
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
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                マイポートフォリオ・成長記録
              </h1>
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  margin: 0,
                }}
              >
                学習の成果とコンセプトの軸が、ここに一つのストーリーとして積み上がっていきます。（ダミー）
              </p>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              {/* 簡易マイページパネル */}
              <div
                style={{
                  padding: "6px 10px",
                  borderRadius: 999,
                  border: "1px solid #e5e7eb",
                  backgroundColor: "white",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 11,
                  color: "#4b5563",
                }}
              >
                <span
                  style={{
                    fontWeight: 600,
                  }}
                >
                  {userName ?? "ゲスト"}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    padding: "4px 8px",
                    borderRadius: 999,
                    border: "none",
                    backgroundColor: "#ef4444",
                    color: "white",
                    fontSize: 10,
                    cursor: "pointer",
                  }}
                >
                  ログアウト
                </button>
              </div>

              <button
                type="button"
                style={{
                  padding: "8px 14px",
                  borderRadius: 999,
                  border: "1px solid #e5e7eb",
                  backgroundColor: "white",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                ポートフォリオをエクスポート（ダミー）
              </button>
            </div>
          </header>

          {/* 学習目標（マイページ要素） */}
          <section
            style={{
              backgroundColor: "white",
              borderRadius: 18,
              padding: 14,
              boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
            }}
          >
            <h2
              style={{
                fontSize: 15,
                fontWeight: 700,
                margin: 0,
                marginBottom: 6,
              }}
            >
              学習目標
            </h2>
            <p
              style={{
                fontSize: 12,
                color: "#6b7280",
                margin: 0,
                marginBottom: 8,
              }}
            >
              チュートリアルで設定した学習目標を、ここで確認できます。必要なときだけ「編集する」ボタンから更新してください。
            </p>

            {/* 現在の学習目標を目立つカードで表示 */}
            {!loadingProfile && learningGoal.trim().length > 0 && (
              <div
                style={{
                  marginBottom: 10,
                  borderRadius: 14,
                  padding: 12,
                  background:
                    "linear-gradient(135deg, #eff6ff, #e0f2fe)",
                  border: "1px solid #bfdbfe",
                  boxShadow: "0 10px 26px rgba(148,163,184,0.35)",
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    color: "#1d4ed8",
                    marginBottom: 4,
                    fontWeight: 600,
                  }}
                >
                  現在の学習目標
                </div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#111827",
                    lineHeight: 1.6,
                  }}
                >
                  {learningGoal}
                </div>
              </div>
            )}

            {loadingProfile ? (
              <p style={{ fontSize: 13 }}>プロフィールを読み込み中...</p>
            ) : editingGoal ? (
              <form
                onSubmit={handleSaveGoal}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <textarea
                  rows={3}
                  value={learningGoal}
                  onChange={(e) => setLearningGoal(e.target.value)}
                  placeholder="あなたの言葉で、今の学習目標を1文で書いてみてください。"
                  style={{
                    width: "100%",
                    borderRadius: 12,
                    border: "1px solid #d1d5db",
                    padding: "8px 10px",
                    fontSize: 13,
                    resize: "vertical",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 11,
                  }}
                >
                  <span style={{ color: "#6b7280" }}>
                    目標はマイポートフォリオや動画ページで参照されます。
                  </span>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setEditingGoal(false)}
                      style={{
                        padding: "8px 10px",
                        borderRadius: 999,
                        border: "1px solid #e5e7eb",
                        backgroundColor: "white",
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      キャンセル
                    </button>
                    <button
                      type="submit"
                      disabled={savingGoal}
                      style={{
                        padding: "8px 14px",
                        borderRadius: 999,
                        border: "none",
                        background:
                          "linear-gradient(90deg, rgba(37,99,235,1), rgba(59,130,246,1))",
                        color: "white",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {savingGoal ? "保存中..." : "学習目標を保存"}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div
                style={{
                  marginTop: 4,
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <button
                  type="button"
                  onClick={() => setEditingGoal(true)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 999,
                    border: "1px solid #e5e7eb",
                    backgroundColor: "white",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  学習目標を編集する
                </button>
              </div>
            )}

            {goalMessage && (
              <p
                style={{
                  marginTop: 6,
                  fontSize: 12,
                  color: "#15803d",
                }}
              >
                {goalMessage}
              </p>
            )}

            {profileError && !loadingProfile && (
              <p
                style={{
                  marginTop: 6,
                  fontSize: 12,
                  color: "#b91c1c",
                }}
              >
                {profileError}
              </p>
            )}
          </section>

          {/* 成果物パネルエリア */}
          <section
            style={{
              backgroundColor: "white",
              borderRadius: 18,
              padding: 16,
              boxShadow: "0 16px 40px rgba(15,23,42,0.10)",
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
              <div>
                <h2
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    marginBottom: 2,
                  }}
                >
                  成果物のスタック（ダミー）
                </h2>
                <p
                  style={{
                    fontSize: 11,
                    color: "#6b7280",
                    margin: 0,
                  }}
                >
                  セクションごとの最終成果物を、カード形式で一覧できるギャラリーです。（ダミー）
                </p>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 12,
                alignItems: "stretch",
              }}
            >
              {stackedWorks.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  style={{
                    borderRadius: 16,
                    border: "1px solid #e5e7eb",
                    background:
                      "linear-gradient(135deg, #f9fafb, #eef2ff)",
                    boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      fontSize: 12,
                      color: "#111827",
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        color: "#6b7280",
                      }}
                    >
                      {w.label}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        padding: "2px 8px",
                        borderRadius: 999,
                        backgroundColor: "#eff6ff",
                        color: "#1d4ed8",
                      }}
                    >
                      {w.badge}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      color: "#6b7280",
                      alignSelf: "flex-end",
                    }}
                  >
                    詳細を見る（ダミー）
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* 学習の軌跡：デザインコンセプトの形成 */}
          <section
            style={{
              backgroundColor: "white",
              borderRadius: 18,
              padding: 16,
              boxShadow: "0 12px 32px rgba(15,23,42,0.08)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    marginBottom: 2,
                  }}
                >
                  学習の軌跡：デザインコンセプトの形成（ダミー）
                </h2>
                <p
                  style={{
                    fontSize: 11,
                    color: "#6b7280",
                    margin: 0,
                  }}
                >
                  全10セクションの学びが、あなたのコンセプトの軸にどう積み重なっているかを振り返ります。（ダミー）
                </p>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              {timelineSections.map((s) => {
                const statusLabel =
                  s.status === "completed"
                    ? "完了"
                    : s.status === "in_progress"
                    ? "進行中"
                    : "未開始";
                const statusColor =
                  s.status === "completed"
                    ? "#16a34a"
                    : s.status === "in_progress"
                    ? "#f59e0b"
                    : "#9ca3af";
                const icon =
                  s.status === "completed"
                    ? "✔"
                    : s.status === "in_progress"
                    ? "…"
                    : "🔒";

                return (
                  <div
                    key={s.id}
                    style={{
                      display: "flex",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        width: 60,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        fontSize: 11,
                        color: "#6b7280",
                      }}
                    >
                      <span>SECTION</span>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        {s.index} / 10
                      </span>
                    </div>

                    <div
                      style={{
                        flex: 1,
                        borderRadius: 14,
                        border: "1px solid #e5e7eb",
                        padding: "10px 12px",
                        backgroundColor: "#f9fafb",
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              marginBottom: 2,
                            }}
                          >
                            {s.title}
                          </div>
                          <p
                            style={{
                              fontSize: 11,
                              color: "#6b7280",
                              margin: 0,
                            }}
                          >
                            {s.description}
                          </p>
                        </div>
                        <span
                          style={{
                            fontSize: 11,
                            padding: "2px 8px",
                            borderRadius: 999,
                            backgroundColor: "#e5e7eb",
                            color: statusColor,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <span>{icon}</span>
                          <span>{statusLabel}</span>
                        </span>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 4,
                          fontSize: 10,
                        }}
                      >
                        {s.skills.map((skill) => (
                          <span
                            key={skill}
                            style={{
                              padding: "2px 6px",
                              borderRadius: 999,
                              backgroundColor: "#eef2ff",
                              color: "#4f46e5",
                            }}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>

                      <div
                        style={{
                          fontSize: 11,
                          color: "#4b5563",
                        }}
                      >
                        <strong>コンセプトへの貢献:</strong> {s.conceptImpact}
                      </div>

                      <button
                        type="button"
                        style={{
                          alignSelf: "flex-end",
                          marginTop: 2,
                          padding: "6px 10px",
                          borderRadius: 999,
                          border: "1px solid #e5e7eb",
                          backgroundColor: "white",
                          fontSize: 11,
                          cursor: "pointer",
                        }}
                      >
                        詳細レポートを見る（ダミー）
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 提出済みの課題一覧（ダミー） */}
          <section
            style={{
              backgroundColor: "white",
              borderRadius: 18,
              padding: 16,
              boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
            }}
          >
            <h2
              style={{
                fontSize: 15,
                fontWeight: 700,
                marginBottom: 4,
              }}
            >
              提出済みの課題（ダミー）
            </h2>
            <p
              style={{
                fontSize: 11,
                color: "#6b7280",
                marginTop: 0,
                marginBottom: 8,
              }}
            >
              これまで提出した課題と、そのステータスを振り返るためのエリアです。（ダミー）
            </p>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {submittedAssignments.map((a) => (
                <div
                  key={a.id}
                  style={{
                    padding: 8,
                    borderRadius: 12,
                    border: "1px solid #e5e7eb",
                    backgroundColor: "#f9fafb",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        marginBottom: 2,
                      }}
                    >
                      {a.title}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "#6b7280",
                      }}
                    >
                      {a.course}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      padding: "2px 8px",
                      borderRadius: 999,
                      backgroundColor: "#ecfdf3",
                      color: a.statusColor,
                    }}
                  >
                    {a.statusLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
