"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabaseClient";

type SectionRow = {
  id: string;
  title: string | null;
  description: string | null;
  order_index: number | null;
  unlock_after_days: number | null;
  cover_image_url: string | null;
};

type VideoRowForProgress = {
  id: string;
  section_id: string | null;
};

type VideoProgressRow = {
  video_id: string;
  videos: {
    section_id: string | null;
  }[] | null;
};

export default function SectionsPage() {
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [elapsedDays, setElapsedDays] = useState<number | null>(null);
  const [isActive, setIsActive] = useState<boolean | null>(null);
  const [plan, setPlan] = useState<string | null>(null);

  const [sectionProgress, setSectionProgress] = useState<
    Record<
      string,
      {
        completed: number;
        total: number;
        percent: number;
      }
    >
  >({});

  useEffect(() => {
    const load = async () => {
      // サブスクリプション開始日から経過日数を計算
      const {
        data: { user },
      } = await supabase.auth.getUser();

      let localElapsedDays: number | null = null;
      let localIsActive = false;

      let userId: string | null = null;

      if (user) {
        userId = user.id;

        // プラン情報を取得
        const { data: profile } = await supabase
          .from("profiles")
          .select("plan")
          .eq("id", user.id)
          .maybeSingle();

        setPlan((profile?.plan as string) ?? null);

        const { data: subscription } = await supabase
          .from("subscriptions")
          .select("status, started_at")
          .eq("user_id", user.id)
          .maybeSingle();

        localIsActive = subscription?.status === "active";

        const startedAt = subscription?.started_at
          ? new Date(subscription.started_at as string)
          : null;

        if (startedAt) {
          const now = new Date();
          const diffMs = now.getTime() - startedAt.getTime();
          localElapsedDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        }
      }

      setElapsedDays(localElapsedDays);
      setIsActive(localIsActive);

      // セクション一覧を取得
      const { data, error } = await supabase
        .from("sections")
        .select(
          "id, title, description, order_index, unlock_after_days, cover_image_url"
        )
        .order("order_index", { ascending: true });

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      const sectionList = ((data as SectionRow[]) ?? []).filter(Boolean);
      setSections(sectionList);

      // 各セクションの動画本数と、視聴済み動画本数から進捗を計算
      const { data: videosData } = await supabase
        .from("videos")
        .select("id, section_id")
        .order("order_index", { ascending: true });

      const perSectionTotal: Record<string, number> = {};
      ((videosData as VideoRowForProgress[]) ?? []).forEach((v) => {
        if (!v.section_id) return;
        perSectionTotal[v.section_id] = (perSectionTotal[v.section_id] ?? 0) + 1;
      });

      const perSectionCompleted: Record<string, number> = {};

      if (userId) {
        const { data: progressData } = await supabase
          .from("video_progress")
          .select("video_id, videos(section_id)")
          .eq("user_id", userId);

        ((progressData as VideoProgressRow[]) ?? []).forEach((row) => {
          const sectionId = row.videos?.[0]?.section_id;
          if (!sectionId) return;
          perSectionCompleted[sectionId] =
            (perSectionCompleted[sectionId] ?? 0) + 1;
        });
      }

      const progressMap: Record<
        string,
        { completed: number; total: number; percent: number }
      > = {};

      sectionList.forEach((s) => {
        const total = perSectionTotal[s.id] ?? 0;
        const completed = perSectionCompleted[s.id] ?? 0;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        progressMap[s.id] = { completed, total, percent };
      });

      setSectionProgress(progressMap);
      setLoading(false);
    };

    load();
  }, []);

  return (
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
          <Sidebar active="sections" />
        </div>

        {/* 右側メインエリア：セクション一覧（1カラム） */}
        <div
          style={{
            flex: 1,
            maxWidth: 960,
            margin: "0 auto",
            padding: 16,
          }}
        >
          <header
            style={{
              marginBottom: 16,
            }}
          >
            <h1
              style={{
                fontSize: 22,
                fontWeight: 700,
                marginBottom: 6,
              }}
            >
              セクション一覧
            </h1>
            <p
              style={{
                fontSize: 13,
                color: "#6b7280",
                margin: 0,
              }}
            >
              あなたのコースを構成するセクション一覧です。各セクションから動画一覧ページに移動できます。
            </p>
          </header>

          {loading ? (
            <div
              style={{
                padding: 16,
                borderRadius: 12,
                backgroundColor: "white",
                boxShadow: "0 8px 24px rgba(15,23,42,0.06)",
                fontSize: 14,
              }}
            >
              読み込み中...
            </div>
          ) : error ? (
            <div
              style={{
                padding: 16,
                borderRadius: 12,
                backgroundColor: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: 13,
              }}
            >
              セクション一覧の取得に失敗しました: {error}
            </div>
          ) : sections.length === 0 ? (
            <div
              style={{
                padding: 16,
                borderRadius: 12,
                backgroundColor: "white",
                border: "1px solid #e5e7eb",
                fontSize: 13,
                color: "#6b7280",
              }}
            >
              まだセクションが登録されていません。管理画面からセクションを作成してください。
            </div>
          ) : (
            <section
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr)",
                gap: 16,
              }}
            >
              {sections.map((s) => {
                const progress = sectionProgress[s.id] ?? {
                  completed: 0,
                  total: 0,
                  percent: 0,
                };
                const percent = Math.max(0, Math.min(progress.percent, 100));
                const radius = 26;
                const circumference = 2 * Math.PI * radius;
                const offset = circumference - (circumference * percent) / 100;

                const unlockDays = s.unlock_after_days ?? 0;
                const hasElapsed = elapsedDays != null;

                const isPaidPlan = plan === "paid";

                const canAccess =
                  unlockDays === 0
                    ? true
                    : isPaidPlan && !!isActive && hasElapsed && elapsedDays! >= unlockDays;

                const daysLeft =
                  !canAccess && hasElapsed
                    ? Math.max(unlockDays - elapsedDays!, 0)
                    : null;

                return (
                  <article
                    key={s.id}
                    className="section-card"
                    style={{
                      backgroundColor: "white",
                      borderRadius: 16,
                      border: "1px solid #e5e7eb",
                      boxShadow: "0 8px 20px rgba(15,23,42,0.04)",
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        opacity: canAccess ? 1 : 0.7,
                      }}
                    >
                      <div
                        style={{
                          height: 120,
                          backgroundColor: "#e5e7eb",
                          position: "relative",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                          color: "#6b7280",
                        }}
                      >
                        {s.cover_image_url ? (
                          <span
                            style={{
                              padding: "4px 8px",
                              borderRadius: 999,
                              backgroundColor: "rgba(15,23,42,0.7)",
                              color: "white",
                              fontSize: 11,
                            }}
                          >
                            カバー画像URLあり
                          </span>
                        ) : (
                          <span>カバー画像未設定</span>
                        )}
                        <span
                          style={{
                            position: "absolute",
                            left: 10,
                            top: 8,
                            fontSize: 11,
                            padding: "2px 8px",
                            borderRadius: 999,
                            backgroundColor: "rgba(15,23,42,0.9)",
                            color: "#f9fafb",
                          }}
                        >
                          SECTION {s.order_index ?? "-"}
                        </span>
                      </div>

                      <div
                        style={{
                          padding: 14,
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                          flex: 1,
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
                          <h2
                            style={{
                              fontSize: 16,
                              fontWeight: 600,
                              margin: 0,
                              color: "#111827",
                              flex: 1,
                            }}
                          >
                            {s.title || "(タイトル未設定)"}
                          </h2>
                          <div
                            style={{
                              width: 72,
                              height: 72,
                              position: "relative",
                            }}
                          >
                            <svg
                              width={72}
                              height={72}
                              viewBox="0 0 72 72"
                            >
                              <circle
                                cx={36}
                                cy={36}
                                r={radius}
                                stroke="#e5e7eb"
                                strokeWidth={5}
                                fill="none"
                              />
                              <circle
                                cx={36}
                                cy={36}
                                r={radius}
                                stroke="#2563eb"
                                strokeWidth={5}
                                fill="none"
                                strokeDasharray={circumference}
                                strokeDashoffset={offset}
                                strokeLinecap="round"
                                transform="rotate(-90 36 36)"
                              />
                            </svg>
                            <div
                              style={{
                                position: "absolute",
                                inset: 0,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 13,
                                color: "#111827",
                                fontWeight: 500,
                              }}
                            >
                              {percent}%
                            </div>
                          </div>
                        </div>

                        {s.description && (
                          <p
                            style={{
                              margin: 0,
                              fontSize: 13,
                              color: "#4b5563",
                            }}
                          >
                            {s.description}
                          </p>
                        )}

                        <div
                          style={{
                            marginTop: 4,
                            fontSize: 11,
                            color: "#6b7280",
                          }}
                        >
                          解放タイミング: 受講開始から {unlockDays}
                          日後
                        </div>

                        <div
                          style={{
                            marginTop: 10,
                            display: "flex",
                            justifyContent: "flex-end",
                          }}
                        >
                          {canAccess ? (
                            <Link
                              href={`/sections/${s.id}`}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "6px 12px",
                                borderRadius: 999,
                                border: "1px solid #d1d5db",
                                backgroundColor: "#111827",
                                color: "#f9fafb",
                                fontSize: 12,
                                textDecoration: "none",
                              }}
                            >
                              セクション詳細へ →
                            </Link>
                          ) : (
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "6px 12px",
                                borderRadius: 999,
                                border: "1px solid #d1d5db",
                                backgroundColor: "#9ca3af",
                                color: "#f9fafb",
                                fontSize: 12,
                                cursor: "not-allowed",
                              }}
                            >
                              🔒 ロック中
                            </div>
                          )}
                        </div>
                      </div>

                      {!canAccess && (
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            backgroundColor: "rgba(15,23,42,0.60)",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                            color: "#f9fafb",
                            fontSize: 12,
                            textAlign: "center",
                          }}
                        >
                          <div style={{ fontSize: 18 }}>🔒</div>
                          <div>
                            {!isPaidPlan
                              ? "このセクションは有料プラン専用です"
                              : !isActive
                              ? "現在プランが有効ではありません"
                              : hasElapsed && daysLeft != null && daysLeft > 0
                              ? "このセクションはまだ開放されていません"
                              : "このセクションは現在ロックされています"}
                          </div>
                          {isPaidPlan && hasElapsed && daysLeft != null && daysLeft > 0 && (
                            <div>
                              あと {daysLeft} 日で開放されます
                            </div>
                          )}
                          {!isPaidPlan && (
                            <Link
                              href="/billing"
                              style={{
                                marginTop: 4,
                                padding: "6px 12px",
                                borderRadius: 999,
                                border: "1px solid #bfdbfe",
                                backgroundColor: "#eff6ff",
                                color: "#1d4ed8",
                                fontSize: 11,
                                fontWeight: 600,
                                textDecoration: "none",
                              }}
                            >
                              有料プランを確認する
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}