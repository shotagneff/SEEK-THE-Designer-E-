"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabaseClient";

type Video = {
  id: string;
  section_id: string;
  order_index: number;
  title: string;
  description: string | null;
  duration_sec: number | null;
};

type SectionMeta = {
  id: string;
  order_index: number | null;
  title: string | null;
};

export function SectionClient({ sectionId }: { sectionId: string }) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [sectionMeta, setSectionMeta] = useState<SectionMeta | null>(null);

  useEffect(() => {
    const load = async () => {
      // セクション情報の取得
      const { data: section, error: sectionError } = await supabase
        .from("sections")
        .select("id, order_index, title")
        .eq("id", sectionId)
        .maybeSingle();

      if (!sectionError && section) {
        setSectionMeta(section as SectionMeta);
      }

      // 動画一覧の取得
      const { data, error } = await supabase
        .from("videos")
        .select(
          "id, section_id, order_index, title, description, duration_sec"
        )
        .eq("section_id", sectionId)
        .order("order_index", { ascending: true });

      if (error) {
        console.error("Failed to load videos", error.message, error);
        setVideos([]);
        return;
      }

      setVideos((data as Video[]) ?? []);
    };

    load();
  }, [sectionId]);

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

        {/* 右側メイン */}
        <div
          style={{
            flex: 1,
            padding: 16,
            backgroundColor: "#ffffff",
            borderRadius: 16,
            boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
          }}
        >
          {/* セクション一覧に戻る */}
          <div
            style={{
              marginBottom: 8,
            }}
          >
            <Link
              href="/sections"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: 12,
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid #e5e7eb",
                backgroundColor: "#ffffff",
                color: "#2563eb",
                textDecoration: "none",
              }}
            >
              ← セクション一覧に戻る
            </Link>
          </div>

          <h1
            style={{
              fontSize: 20,
              fontWeight: 700,
              marginBottom: 8,
              color: "#111827",
            }}
          >
            {sectionMeta ? (
              (() => {
                const num = sectionMeta.order_index ?? "-";
                const title = sectionMeta.title ?? "";
                const startsWithSection = title.startsWith("セクション");

                if (title && startsWithSection) {
                  // タイトルにすでに「セクション〜」が含まれている場合はそのまま表示
                  return title;
                }

                if (title) {
                  return `セクション${num}: ${title}`;
                }

                return `セクション${num}`;
              })()
            ) : (
              <>セクション{sectionId}</>
            )}
          </h1>
          <p
            style={{
              fontSize: 13,
              color: "#4b5563",
              margin: 0,
              marginBottom: 16,
            }}
          >
            ここにセクション詳細ページのコンテンツを戻していきます。
          </p>

          <section
            style={{
              background:
                "linear-gradient(135deg, #f9fafb, #e5e7eb)", // 淡いグラデーション背景
              borderRadius: 16,
              padding: 14,
              border: "1px solid #e5e7eb",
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
              <h2
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "#111827",
                }}
              >
                このセクションの動画
              </h2>
              <span
                style={{
                  fontSize: 11,
                  color: "#6b7280",
                }}
              >
                全 {videos.length} 本
              </span>
            </div>

            {videos.length === 0 ? (
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  margin: 0,
                }}
              >
                まだこのセクションに動画が登録されていません。
              </p>
            ) : (
              <ul
                className="videos-grid"
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                }}
              >
                {videos.map((v) => {
                  const minutes = v.duration_sec
                    ? Math.floor(v.duration_sec / 60)
                    : null;
                  const seconds = v.duration_sec
                    ? v.duration_sec % 60
                    : null;
                  const durationLabel =
                    minutes != null && seconds != null
                      ? `${minutes.toString().padStart(1, "0")}:${seconds
                          .toString()
                          .padStart(2, "0")}`
                      : "--:--";

                  // TODO: 実際の視聴ステータスがあればここで切り替える
                  const statusLabel = "未視聴";

                  return (
                    <li
                      key={v.id}
                      className="video-card"
                      style={{
                        borderRadius: 16,
                        backgroundColor: "#ffffff",
                        padding: 0,
                        border: "1px solid #c7d2fe",
                        overflow: "hidden",
                        boxShadow: "0 10px 25px rgba(15,23,42,0.06)",
                      }}
                    >
                      <Link
                        href={`/videos/${v.id}`}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                          padding: 14,
                          textDecoration: "none",
                          color: "inherit",
                        }}
                      >
                        {/* サムネイル（ダミー背景＋再生アイコン） */}
                        <div
                          style={{
                            position: "relative",
                            borderRadius: 10,
                            overflow: "hidden",
                            background:
                              "radial-gradient(circle at 0% 0%, #4f46e5, transparent 60%), radial-gradient(circle at 100% 100%, #f97316, transparent 60%)",
                            height: 180,
                          }}
                        >
                          <button
                            type="button"
                            style={{
                              position: "absolute",
                              left: "50%",
                              top: "50%",
                              transform: "translate(-50%, -50%)",
                              width: 32,
                              height: 32,
                              borderRadius: "50%",
                              border: "none",
                              backgroundColor: "rgba(15,23,42,0.9)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                            }}
                            aria-label="動画を再生する"
                          >
                            <span
                              style={{
                                marginLeft: 2,
                                borderStyle: "solid",
                                borderWidth: "6px 0 6px 10px",
                                borderColor:
                                  "transparent transparent transparent white",
                              }}
                            />
                          </button>

                          <span
                            style={{
                              position: "absolute",
                              right: 6,
                              bottom: 4,
                              padding: "2px 6px",
                              borderRadius: 999,
                              fontSize: 10,
                              backgroundColor: "rgba(15,23,42,0.9)",
                              color: "#f9fafb",
                            }}
                          >
                            {durationLabel}
                          </span>
                        </div>

                        {/* タイトルとステータス */}
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 4,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              color: "#111827",
                            }}
                          >
                            {v.title}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 11,
                                color: "#6b7280",
                              }}
                            >
                              ステータス:
                            </span>
                            <span
                              style={{
                                fontSize: 11,
                                padding: "2px 8px",
                                borderRadius: 999,
                                backgroundColor: "#e0f2fe",
                                color: "#0369a1",
                              }}
                            >
                              {statusLabel}
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* セクション課題エリア（ダミー） */}
          <section
            style={{
              marginTop: 16,
              backgroundColor: "#ffffff",
              borderRadius: 16,
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              border: "1px solid #e5e7eb",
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
                <h2
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    color: "#111827",
                    marginBottom: 2,
                  }}
                >
                  このセクションの課題（ダミー）
                </h2>
                <p
                  style={{
                    fontSize: 12,
                    color: "#4b5563",
                    margin: 0,
                  }}
                >
                  提供価値や仮説を言語化し、学んだ内容を自分のプロジェクトに落とし込んでみましょう。
                </p>
              </div>
              <div
                style={{
                  textAlign: "right",
                  fontSize: 11,
                  color: "#6b7280",
                }}
              >
                <div>ステータス: 未提出（ダミー）</div>
                <div>提出期限: 任意</div>
              </div>
            </div>

            <div
              style={{
                borderRadius: 12,
                backgroundColor: "#f9fafb",
                border: "1px solid #e5e7eb",
                padding: 10,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <label
                style={{
                  fontSize: 12,
                  color: "#111827",
                  fontWeight: 500,
                }}
              >
                テキスト回答（ダミー）
              </label>
              <textarea
                rows={4}
                placeholder="ここに課題の回答を入力してください。100〜1000文字程度を目安に、自分のケースや気づきを整理してみましょう。（ダミー）"
                style={{
                  width: "100%",
                  borderRadius: 10,
                  border: "1px solid #4b5563",
                  padding: "8px 10px",
                  fontSize: 12,
                  color: "#111827",
                  backgroundColor: "#ffffff",
                  resize: "vertical",
                }}
              />

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  marginTop: 4,
                }}
              >
                <label
                  style={{
                    fontSize: 12,
                    color: "#111827",
                    fontWeight: 500,
                  }}
                >
                  ファイルを添付（任意・ダミー）
                </label>
                <input
                  type="file"
                  style={{
                    fontSize: 11,
                    color: "#111827",
                  }}
                />
                <span
                  style={{
                    fontSize: 11,
                    color: "#6b7280",
                  }}
                >
                  対応例: PDF, PPTX, DOCX, JPG, PNG など（ダミー）
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  marginTop: 4,
                }}
              >
                <label
                  style={{
                    fontSize: 12,
                    color: "#111827",
                    fontWeight: 500,
                  }}
                >
                  URL を添付（任意・ダミー）
                </label>
                <input
                  type="url"
                  placeholder="ポートフォリオや Notion、Figma などのURLを入力してください。（ダミー）"
                  style={{
                    borderRadius: 10,
                    border: "1px solid #d1d5db",
                    padding: "8px 10px",
                    fontSize: 12,
                    color: "#111827",
                    backgroundColor: "#ffffff",
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                marginTop: 6,
              }}
            >
              <button
                type="button"
                style={{
                  padding: "8px 12px",
                  borderRadius: 999,
                  border: "1px solid #d1d5db",
                  backgroundColor: "#ffffff",
                  color: "#111827",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                下書き保存（ダミー）
              </button>
              <button
                type="button"
                style={{
                  padding: "8px 16px",
                  borderRadius: 999,
                  border: "none",
                  backgroundColor: "#2563eb",
                  color: "white",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                課題を提出する（ダミー）
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}