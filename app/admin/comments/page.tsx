"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabaseClient";

// video_comments テーブル用の型
// videos テーブルと結合して、動画タイトルも軽く表示する

type CommentRow = {
  id: string;
  video_id: string;
  user_id: string;
  content: string;
  status: "pending" | "approved" | "rejected" | string;
  created_at: string;
  videos?: {
    title: string | null;
  }[] | null;
};

type ReplyRow = {
  id: string;
  video_id: string;
  comment_id: string;
  user_id: string;
  content: string;
  status: "pending" | "approved" | "rejected" | string;
  created_at: string;
};

export default function AdminCommentsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [checkingRole, setCheckingRole] = useState(true);
  const [rows, setRows] = useState<CommentRow[]>([]);
  const [replyRows, setReplyRows] = useState<ReplyRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: me } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (me?.role !== "admin") {
        router.replace("/login");
        return;
      }

      setCheckingRole(false);

      const { data, error } = await supabase
        .from("video_comments")
        .select("id, video_id, user_id, content, status, created_at, videos(title)")
        .order("status", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      setRows((data as CommentRow[]) ?? []);

      // 返信も取得
      const { data: replyData, error: replyError } = await supabase
        .from("video_comment_replies")
        .select("id, video_id, comment_id, user_id, content, status, created_at")
        .order("status", { ascending: true })
        .order("created_at", { ascending: false });

      if (replyError) {
        setError(replyError.message);
        setLoading(false);
        return;
      }

      setReplyRows((replyData as ReplyRow[]) ?? []);
      setLoading(false);
    };

    load();
  }, [router]);

  const handleUpdateStatus = async (id: string, nextStatus: "approved" | "rejected") => {
    setUpdatingId(id);
    setError(null);

    try {
      const { error } = await supabase
        .from("video_comments")
        .update({ status: nextStatus })
        .eq("id", id);

      if (error) {
        setError(error.message ?? "ステータス更新に失敗しました");
        return;
      }

      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r))
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const pending = rows.filter((r) => r.status === "pending");
  const approvedRecent = rows
    .filter((r) => r.status === "approved")
    .slice(0, 20);

  const pendingReplies = replyRows.filter((r) => r.status === "pending");
  const approvedRecentReplies = replyRows
    .filter((r) => r.status === "approved")
    .slice(0, 20);

  const handleDeleteComment = async (id: string) => {
    setUpdatingId(id);
    setError(null);

    try {
      const { error } = await supabase
        .from("video_comments")
        .delete()
        .eq("id", id);

      if (error) {
        setError(error.message ?? "コメントの削除に失敗しました");
        return;
      }

      setRows((prev) => prev.filter((r) => r.id !== id));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateReplyStatus = async (
    id: string,
    nextStatus: "approved" | "rejected"
  ) => {
    setUpdatingId(id);
    setError(null);

    try {
      const { error } = await supabase
        .from("video_comment_replies")
        .update({ status: nextStatus })
        .eq("id", id);

      if (error) {
        setError(error.message ?? "返信ステータス更新に失敗しました");
        return;
      }

      setReplyRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r))
      );
    } finally {
      setUpdatingId(null);
    }
  };

  if (checkingRole || loading) {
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
          <Sidebar active="dashboard" />
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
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
          </div>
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
        <Sidebar active="dashboard" />
        <div style={{ flex: 1 }}>
          {/* ヘッダー */}
          <header
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  marginBottom: 4,
                }}
              >
                コメント承認（admin専用）
              </h1>
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  margin: 0,
                }}
              >
                受講者から送信された動画コメントを確認し、承認または却下できます。
              </p>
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
                marginBottom: 12,
              }}
            >
              {error}
            </div>
          )}

          {/* 承認待ちコメント */}
          <section
            style={{
              backgroundColor: "white",
              borderRadius: 18,
              padding: 16,
              boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
              marginBottom: 16,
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
                  fontWeight: 700,
                }}
              >
                承認待ちコメント
              </h2>
              <span
                style={{
                  fontSize: 11,
                  color: "#6b7280",
                }}
              >
                {pending.length} 件
              </span>
            </div>

            {pending.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: "#9ca3af",
                }}
              >
                現在、承認待ちのコメントはありません。
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {pending.map((c) => {
                  const created = new Date(c.created_at);
                  const createdLabel = created.toLocaleString("ja-JP", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={c.id}
                      style={{
                        borderRadius: 12,
                        border: "1px solid #e5e7eb",
                        backgroundColor: "#f9fafb",
                        padding: 12,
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
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        <span>
                          動画: {c.videos?.[0]?.title ?? "(タイトル未設定)"}
                        </span>
                        <span>投稿日時: {createdLabel}</span>
                      </div>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 13,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {c.content}
                      </p>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          gap: 8,
                          marginTop: 4,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(c.id, "rejected")}
                          disabled={updatingId === c.id}
                          style={{
                            padding: "4px 10px",
                            borderRadius: 999,
                            border: "1px solid #fecaca",
                            backgroundColor: "#fef2f2",
                            color: "#b91c1c",
                            fontSize: 12,
                            cursor: updatingId === c.id ? "not-allowed" : "pointer",
                          }}
                        >
                          却下
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(c.id, "approved")}
                          disabled={updatingId === c.id}
                          style={{
                            padding: "4px 10px",
                            borderRadius: 999,
                            border: "none",
                            backgroundColor: "#16a34a",
                            color: "white",
                            fontSize: 12,
                            cursor: updatingId === c.id ? "not-allowed" : "pointer",
                          }}
                        >
                          承認
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 最近承認されたコメント（参考用） */}
          <section
            style={{
              backgroundColor: "white",
              borderRadius: 18,
              padding: 16,
              boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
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
                  fontWeight: 700,
                }}
              >
                最近承認されたコメント（最新20件）
              </h2>
              <span
                style={{
                  fontSize: 11,
                  color: "#6b7280",
                }}
              >
                {approvedRecent.length} 件
              </span>
            </div>

            {approvedRecent.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: "#9ca3af",
                }}
              >
                まだ承認済みのコメントはありません。
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                {approvedRecent.map((c) => {
                  const created = new Date(c.created_at);
                  const createdLabel = created.toLocaleString("ja-JP", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={c.id}
                      style={{
                        borderRadius: 10,
                        border: "1px solid #e5e7eb",
                        backgroundColor: "#f9fafb",
                        padding: 10,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        <span>
                          動画: {c.videos?.[0]?.title ?? "(タイトル未設定)"}
                        </span>
                        <span>承認日時: {createdLabel}</span>
                      </div>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 13,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {c.content}
                      </p>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          marginTop: 4,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          disabled={updatingId === c.id}
                          style={{
                            padding: "3px 10px",
                            borderRadius: 999,
                            border: "1px solid #fecaca",
                            backgroundColor: "#fef2f2",
                            color: "#b91c1c",
                            fontSize: 11,
                            cursor:
                              updatingId === c.id ? "not-allowed" : "pointer",
                          }}
                        >
                          コメントを削除
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 返信の承認 */}
          <section
            style={{
              marginTop: 20,
              backgroundColor: "white",
              borderRadius: 18,
              padding: 16,
              boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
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
                  fontWeight: 700,
                }}
              >
                返信の承認
              </h2>
              <span
                style={{
                  fontSize: 11,
                  color: "#6b7280",
                }}
              >
                承認待ち {pendingReplies.length} 件
              </span>
            </div>

            {pendingReplies.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: "#9ca3af",
                }}
              >
                現在、承認待ちの返信はありません。
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {pendingReplies.map((r) => {
                  const created = new Date(r.created_at);
                  const createdLabel = created.toLocaleString("ja-JP", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={r.id}
                      style={{
                        borderRadius: 12,
                        border: "1px solid #e5e7eb",
                        backgroundColor: "#f9fafb",
                        padding: 12,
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
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        <span>返信対象コメントID: {r.comment_id}</span>
                        <span>投稿日時: {createdLabel}</span>
                      </div>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 13,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {r.content}
                      </p>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          gap: 8,
                          marginTop: 4,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleUpdateReplyStatus(r.id, "rejected")}
                          disabled={updatingId === r.id}
                          style={{
                            padding: "4px 10px",
                            borderRadius: 999,
                            border: "1px solid #fecaca",
                            backgroundColor: "#fef2f2",
                            color: "#b91c1c",
                            fontSize: 12,
                            cursor:
                              updatingId === r.id ? "not-allowed" : "pointer",
                          }}
                        >
                          却下
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateReplyStatus(r.id, "approved")}
                          disabled={updatingId === r.id}
                          style={{
                            padding: "4px 10px",
                            borderRadius: 999,
                            border: "none",
                            backgroundColor: "#16a34a",
                            color: "white",
                            fontSize: 12,
                            cursor:
                              updatingId === r.id ? "not-allowed" : "pointer",
                          }}
                        >
                          承認
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 最近承認された返信 */}
          <section
            style={{
              marginTop: 16,
              backgroundColor: "white",
              borderRadius: 18,
              padding: 16,
              boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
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
                  fontWeight: 700,
                }}
              >
                最近承認された返信（最新20件）
              </h2>
              <span
                style={{
                  fontSize: 11,
                  color: "#6b7280",
                }}
              >
                {approvedRecentReplies.length} 件
              </span>
            </div>

            {approvedRecentReplies.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: "#9ca3af",
                }}
              >
                まだ承認済みの返信はありません。
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                {approvedRecentReplies.map((r) => {
                  const created = new Date(r.created_at);
                  const createdLabel = created.toLocaleString("ja-JP", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={r.id}
                      style={{
                        borderRadius: 10,
                        border: "1px solid #e5e7eb",
                        backgroundColor: "#f9fafb",
                        padding: 10,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        <span>返信対象コメントID: {r.comment_id}</span>
                        <span>承認日時: {createdLabel}</span>
                      </div>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 13,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {r.content}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
