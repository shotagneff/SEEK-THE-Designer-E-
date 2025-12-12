"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabaseClient";

type Video = {
  id: string;
  section_id: string;
  title: string;
  description: string | null;
  duration_sec: number | null;
};

type SectionMeta = {
  title: string | null;
  order_index: number | null;
};

type VideoComment = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  like_count: number | null;
  status?: string;
};

type VideoCommentReply = {
  id: string;
  comment_id: string;
  user_id: string;
  content: string;
  created_at: string;
  status: string;
};

export default function VideoPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const videoId = params.id;

  const [video, setVideo] = useState<Video | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [comments, setComments] = useState<VideoComment[]>([]);
  const [replies, setReplies] = useState<VideoCommentReply[]>([]);
  const [commentContent, setCommentContent] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentMessage, setCommentMessage] = useState<string | null>(null);
  const [likingCommentId, setLikingCommentId] = useState<string | null>(null);
  const [sectionMeta, setSectionMeta] = useState<SectionMeta | null>(null);
  const [likedCommentIds, setLikedCommentIds] = useState<string[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyOpenIds, setReplyOpenIds] = useState<string[]>([]);
  const [replySubmittingId, setReplySubmittingId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [videoLikeCount, setVideoLikeCount] = useState<number>(0);
  const [hasLikedVideo, setHasLikedVideo] = useState<boolean>(false);
  const [learningGoal, setLearningGoal] = useState<string | null>(null);
  const [prevVideoId, setPrevVideoId] = useState<string | null>(null);
  const [nextVideoId, setNextVideoId] = useState<string | null>(null);
  const [nextVideoTitle, setNextVideoTitle] = useState<string | null>(null);
  const [sectionProgress, setSectionProgress] = useState<
    | {
        completed: number;
        total: number;
        percent: number;
      }
    | null
  >(null);

  useEffect(() => {
    const loadVideo = async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("id, section_id, title, description, duration_sec, order_index")
        .eq("id", videoId)
        .maybeSingle();

      if (error) {
        console.error("Failed to load video", error.message, error);
        setVideo(null);
        setPrevVideoId(null);
        setNextVideoId(null);
        return;
      }

      const current = data as Video & { order_index?: number | null };
      setVideo(current);

      // 同じセクション内の前後動画を計算
      if (current.section_id) {
        const { data: siblings, error: siblingsError } = await supabase
          .from("videos")
          .select("id, section_id, title, order_index")
          .eq("section_id", current.section_id)
          .order("order_index", { ascending: true });

        if (!siblingsError && siblings) {
          const list = siblings as {
            id: string;
            title?: string | null;
            order_index: number | null;
          }[];
          const idx = list.findIndex((v) => v.id === current.id);
          const prev = idx > 0 ? list[idx - 1].id : null;
          const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1].id : null;
          setPrevVideoId(prev);
          setNextVideoId(next);

          if (next) {
            const nextMeta = list.find((v) => v.id === next);
            setNextVideoTitle(nextMeta?.title ?? null);
          } else {
            setNextVideoTitle(null);
          }
        } else {
          setPrevVideoId(null);
          setNextVideoId(null);
          setNextVideoTitle(null);
        }
      } else {
        setPrevVideoId(null);
        setNextVideoId(null);
        setNextVideoTitle(null);
      }
    };

    loadVideo();
  }, [videoId]);

  // ログインユーザーを取得
  useEffect(() => {
    const loadUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setCurrentUserId(user?.id ?? null);
    };

    loadUser();
  }, []);

  // プロフィールから学習目標を取得
  useEffect(() => {
    const loadLearningGoal = async () => {
      if (!currentUserId) {
        setLearningGoal(null);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("learning_goal")
        .eq("id", currentUserId)
        .maybeSingle();

      if (error) {
        console.error("Failed to load learning goal", error.message, error);
        setLearningGoal(null);
        return;
      }

      setLearningGoal((data?.learning_goal as string) ?? null);
    };

    loadLearningGoal();
  }, [currentUserId]);

  // 動画自体の高評価数と、現在のユーザーが高評価済みかどうかを取得
  useEffect(() => {
    const loadVideoLikes = async () => {
      if (!videoId) return;

      // 合計いいね数
      const { count, error } = await supabase
        .from("video_likes")
        .select("id", { count: "exact", head: true })
        .eq("video_id", videoId);

      if (!error) {
        setVideoLikeCount(count ?? 0);
      }

      if (!currentUserId) {
        setHasLikedVideo(false);
        return;
      }

      const { data: myLike } = await supabase
        .from("video_likes")
        .select("id")
        .eq("video_id", videoId)
        .eq("user_id", currentUserId)
        .maybeSingle();

      setHasLikedVideo(!!myLike);
    };

    loadVideoLikes();
  }, [videoId, currentUserId]);

  const videoTitle =
    video?.title ?? `動画${videoId}: 色彩理論のイントロダクション（ダミー）`;

  const totalDurationLabel = (() => {
    if (!video?.duration_sec) return "0:00";
    const minutes = Math.floor(video.duration_sec / 60);
    const seconds = video.duration_sec % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  })();

  // 動画に紐づくセクション情報を取得して、正しいセクション名を表示する
  useEffect(() => {
    const loadSectionMeta = async () => {
      if (!video?.section_id) {
        setSectionMeta(null);
        return;
      }

      const { data, error } = await supabase
        .from("sections")
        .select("title, order_index")
        .eq("id", video.section_id)
        .maybeSingle();

      if (error) {
        console.error("Failed to load section meta", error.message, error);
        setSectionMeta(null);
        return;
      }

      setSectionMeta({
        title: (data as any)?.title ?? null,
        order_index: (data as any)?.order_index ?? null,
      });
    };

    loadSectionMeta();
  }, [video?.section_id]);

  // セクション単位の進捗（このセクション内で何本中何本完了しているか）を取得
  useEffect(() => {
    const loadSectionProgress = async () => {
      if (!video?.section_id || !currentUserId) {
        setSectionProgress(null);
        return;
      }

      const { data: sectionVideos, error: sectionError } = await supabase
        .from("videos")
        .select("id")
        .eq("section_id", video.section_id)
        .order("order_index", { ascending: true });

      if (sectionError || !sectionVideos || sectionVideos.length === 0) {
        setSectionProgress(null);
        return;
      }

      const videoIds = (sectionVideos as { id: string }[]).map((v) => v.id);

      const { data: progressRows, error: progressError } = await supabase
        .from("video_progress")
        .select("video_id")
        .eq("user_id", currentUserId)
        .in("video_id", videoIds);

      if (progressError) {
        console.error(
          "Failed to load section progress",
          progressError.message,
          progressError
        );
        setSectionProgress(null);
        return;
      }

      const completedSet = new Set<string>(
        ((progressRows as { video_id: string }[]) ?? []).map((r) => r.video_id)
      );

      const total = videoIds.length;
      const completed = Array.from(completedSet).filter((id) =>
        videoIds.includes(id)
      ).length;
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

      setSectionProgress({ completed, total, percent });
    };

    loadSectionProgress();
  }, [video?.section_id, currentUserId]);

  useEffect(() => {
    const loadComments = async () => {
      const { data, error } = await supabase
        .from("video_comments")
        .select("id, user_id, content, created_at, like_count, status")
        .eq("video_id", videoId)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to load comments", error.message, error);
        setComments([]);
        return;
      }
      const list = (data as VideoComment[]) ?? [];
      // 各動画につき最大3件まで表示（新しい順）
      setComments(list.slice(0, 3));
    };

    loadComments();
  }, [videoId]);

  // この動画に対して、ログインユーザーが既にいいねしたコメントID一覧を取得
  useEffect(() => {
    const loadLikes = async () => {
      if (!currentUserId) {
        setLikedCommentIds([]);
        return;
      }

      const { data, error } = await supabase
        .from("video_comment_likes")
        .select("comment_id")
        .eq("video_id", videoId)
        .eq("user_id", currentUserId);

      if (error) {
        console.error("Failed to load comment likes", error.message, error);
        setLikedCommentIds([]);
        return;
      }

      setLikedCommentIds((data as { comment_id: string }[]).map((d) => d.comment_id));
    };

    loadLikes();
  }, [videoId, currentUserId]);

  // この動画の承認済み返信を読み込む
  useEffect(() => {
    const loadReplies = async () => {
      const { data, error } = await supabase
        .from("video_comment_replies")
        .select("id, comment_id, user_id, content, created_at, status")
        .eq("video_id", videoId)
        .eq("status", "approved")
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Failed to load comment replies", error.message, error);
        setReplies([]);
        return;
      }

      setReplies((data as VideoCommentReply[]) ?? []);
    };

    loadReplies();
  }, [videoId]);

  const handleLikeComment = async (commentId: string) => {
    if (likingCommentId) return;
    if (likedCommentIds.includes(commentId)) return;

    const target = comments.find((c) => c.id === commentId);
    if (!target) return;

    setLikingCommentId(commentId);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error("Failed to get user for like", userError.message, userError);
      }

      if (!user) {
        router.push("/login");
        return;
      }

      // まず like 履歴を追加（1ユーザー1回を DB 制約で担保）
      const { error: likeError } = await supabase
        .from("video_comment_likes")
        .insert({
          video_id: videoId,
          comment_id: commentId,
          user_id: user.id,
        });

      if (likeError) {
        console.error("Failed to insert comment like", likeError.message, likeError);
        return;
      }

      const currentCount = target.like_count ?? 0;
      const nextCount = currentCount + 1;

      const { error: updateError } = await supabase
        .from("video_comments")
        .update({ like_count: nextCount })
        .eq("id", commentId);

      if (updateError) {
        console.error("Failed to update like count", updateError.message, updateError);
        return;
      }

      // フロント側も更新
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? {
                ...c,
                like_count: nextCount,
              }
            : c
        )
      );
      setLikedCommentIds((prev) =>
        prev.includes(commentId) ? prev : [...prev, commentId]
      );
    } finally {
      setLikingCommentId(null);
    }
  };

  const handleLikeVideo = async () => {
    if (hasLikedVideo) return;

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      console.error("Failed to get user for video like", userError.message, userError);
    }

    if (!user) {
      router.push("/login");
      return;
    }

    const { error } = await supabase
      .from("video_likes")
      .insert({
        video_id: videoId,
        user_id: user.id,
      });

    if (error) {
      console.error("Failed to like video", error.message, error);
      return;
    }

    setHasLikedVideo(true);
    setVideoLikeCount((prev) => prev + 1);
  };

  const handleToggleReply = (commentId: string) => {
    setReplyOpenIds((prev) =>
      prev.includes(commentId)
        ? prev.filter((id) => id !== commentId)
        : [...prev, commentId]
    );
  };

  const handleSubmitReply = async (commentId: string) => {
    const raw = replyDrafts[commentId] ?? "";
    const trimmed = raw.trim();
    if (!trimmed) return;

    setReplySubmittingId(commentId);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error("Failed to get user for reply", userError.message, userError);
      }

      if (!user) {
        router.push("/login");
        return;
      }

      const { error } = await supabase.from("video_comment_replies").insert({
        video_id: videoId,
        comment_id: commentId,
        user_id: user.id,
        content: trimmed,
        status: "pending", // 承認待ちとして保存
      });

      if (error) {
        console.error("Failed to submit reply", error.message, error);
        return;
      }

      // 承認制のため、ここでは一覧に即反映せず、入力だけクリア
      setReplyDrafts((prev) => ({ ...prev, [commentId]: "" }));
    } finally {
      setReplySubmittingId(null);
    }
  };

  const handleSubmitComment = async (event: { preventDefault: () => void }) => {
    event.preventDefault();

    if (!commentContent.trim()) {
      return;
    }

    setIsSubmittingComment(true);
    setCommentMessage(null);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error("Failed to get user for comment", userError.message, userError);
      }

      if (!user) {
        router.push("/login");
        return;
      }

      const { error } = await supabase.from("video_comments").insert({
        video_id: videoId,
        user_id: user.id,
        content: commentContent.trim(),
        status: "pending",
      });

      if (error) {
        console.error("Failed to submit comment", error.message, error);
        setCommentMessage("コメントの送信に失敗しました。時間をおいて再度お試しください。");
        return;
      }

      setCommentContent("");
      setCommentMessage("コメントを送信しました。管理者の承認後に表示されます。");
    } finally {
      setIsSubmittingComment(false);
    }
  };
    return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#f3f4f6",
        padding: "16px 16px 32px",
      }}
    >
      <div className="layout-main">
        {/* 左サイドバー（PC向け） */}
        <div className="sidebar-desktop">
          <Sidebar active="sections" />
        </div>

        {/* 右側メインエリア */}
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            gap: 16,
            flex: 1,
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
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 16,
                }}
              >
                学習プラットフォーム（ダミー）
              </div>
              <div
                style={{
                  position: "relative",
                }}
              >
                <input
                  type="text"
                  placeholder="検索"
                  style={{
                    width: 220,
                    padding: "6px 28px 6px 10px",
                    borderRadius: 999,
                    border: "1px solid #e5e7eb",
                    fontSize: 12,
                    backgroundColor: "white",
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    fontSize: 14,
                    color: "#9ca3af",
                  }}
                >
                  🔍
                </span>
              </div>
            </div>

            <nav
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                fontSize: 12,
                color: "#4b5563",
              }}
            >
              {/* モバイル用ハンバーガー */}
              <button
                type="button"
                className="sidebar-mobile-toggle"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  border: "1px solid #e5e7eb",
                  backgroundColor: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
                onClick={() => setIsSidebarOpen(true)}
                aria-label="メニューを開く"
              >
                <span
                  style={{
                    width: 14,
                    height: 2,
                    backgroundColor: "#111827",
                    boxShadow: "0 4px 0 #111827, 0 -4px 0 #111827",
                  }}
                />
              </button>

              <button style={navButtonStyle} type="button">
                ダッシュボード
              </button>
              <button style={navButtonStyle} type="button">
                コース一覧
              </button>
              <button style={navButtonStyle} type="button">
                コミュニティ
              </button>
              <button style={navButtonStyle} type="button">
                ヘルプ
              </button>
            </nav>
          </header>

          {/* パンくず */}
          <div
            style={{
              fontSize: 11,
              color: "#6b7280",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              style={{
                border: "none",
                background: "none",
                padding: 0,
                margin: 0,
                cursor: "pointer",
                fontSize: 11,
                color: "#2563eb",
              }}
            >
              ダッシュボード
            </button>
            <span>/</span>
            {video?.section_id ? (
              <>
                <button
                  type="button"
                  onClick={() => router.push(`/sections/${video.section_id}`)}
                  style={{
                    border: "none",
                    background: "none",
                    padding: 0,
                    margin: 0,
                    cursor: "pointer",
                    fontSize: 11,
                    color: "#2563eb",
                  }}
                >
                  セクション
                </button>
                <span>/</span>
              </>
            ) : null}
            <span>{videoTitle}</span>
          </div>

          {/* メインコンテンツ */}
          <section
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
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
                {sectionMeta
                  ? `セクション${
                      sectionMeta.order_index ?? ""
                    }${sectionMeta.title ? `: ${sectionMeta.title}` : ""}`
                  : "セクション"}
              </h1>
              {sectionProgress && (
                <div
                  style={{
                    marginTop: 4,
                    marginBottom: 4,
                    fontSize: 11,
                    color: "#6b7280",
                  }}
                >
                  <div
                    style={{
                      marginBottom: 2,
                    }}
                  >
                    セクション進捗: {sectionProgress.completed} /{" "}
                    {sectionProgress.total} 本 完了（{sectionProgress.percent}%）
                  </div>
                  <div
                    style={{
                      width: 260,
                      height: 6,
                      borderRadius: 999,
                      backgroundColor: "#e5e7eb",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${sectionProgress.percent}%`,
                        height: "100%",
                        background:
                          "linear-gradient(90deg, #22c55e, #22c55e80)",
                      }}
                    />
                  </div>
                </div>
              )}
              <div
                style={{
                  marginTop: 2,
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#111827",
                }}
              >
                {videoTitle}
              </div>
              <div
                style={{
                  marginTop: 6,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12,
                }}
              >
                <button
                  type="button"
                  onClick={handleLikeVideo}
                  disabled={hasLikedVideo}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 999,
                    border: hasLikedVideo
                      ? "1px solid #2563eb"
                      : "1px solid #d1d5db",
                    backgroundColor: hasLikedVideo ? "#e0f2fe" : "#f9fafb",
                    color: hasLikedVideo ? "#1d4ed8" : "#374151",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    cursor: hasLikedVideo ? "not-allowed" : "pointer",
                  }}
                >
                  <span
                    style={{
                      fontSize: 14,
                    }}
                  >
                    👍
                  </span>
                  <span>
                    {hasLikedVideo
                      ? "この動画を高評価済み"
                      : "この動画を高評価"}
                  </span>
                </button>
                <span
                  style={{
                    color: "#6b7280",
                    fontSize: 11,
                  }}
                >
                  高評価 {videoLikeCount}
                </span>
              </div>
            </div>

            {/* 動画プレイヤー */}
            <div
              style={{
                backgroundColor: "white",
                borderRadius: 18,
                padding: 12,
                boxShadow: "0 12px 32px rgba(15,23,42,0.10)",
                border: "2px solid #bfdbfe",
              }}
            >
              <div
                style={{
                  position: "relative",
                  borderRadius: 12,
                  overflow: "hidden",
                  backgroundColor: "#020617",
                  minHeight: 260,
                }}
              >
                {/* 再生 UI ダミー */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "radial-gradient(circle at 20% 0%, rgba(59,130,246,0.8), transparent 55%), radial-gradient(circle at 80% 100%, rgba(96,165,250,0.7), transparent 55%)",
                  }}
                />
                <button
                  type="button"
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    transform: "translate(-50%, -50%)",
                    width: 60,
                    height: 60,
                    borderRadius: "50%",
                    border: "none",
                    backgroundColor: "rgba(15,23,42,0.9)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      marginLeft: 2,
                      borderStyle: "solid",
                      borderWidth: "10px 0 10px 18px",
                      borderColor:
                        "transparent transparent transparent white",
                    }}
                  />
                </button>

                {/* 再生バー＆時間 */}
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    padding: "10px 14px 12px",
                    fontSize: 11,
                    color: "#e5e7eb",
                  }}
                >
                  <div
                    style={{
                      height: 4,
                      borderRadius: 999,
                      backgroundColor: "rgba(15,23,42,0.7)",
                      overflow: "hidden",
                      marginBottom: 4,
                    }}
                  >
                    <div
                      style={{
                        width: "10%",
                        height: "100%",
                        backgroundColor: "#3b82f6",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>0:37</span>
                    <span>{totalDurationLabel}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* コメントエリア */}
            <div
              style={{
                marginTop: 12,
                backgroundColor: "white",
                borderRadius: 16,
                boxShadow: "0 8px 24px rgba(15,23,42,0.06)",
                padding: "12px 16px 14px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h2
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    margin: 0,
                  }}
                >
                  この動画へのコメント
                </h2>
                <span
                  style={{
                    fontSize: 11,
                    color: "#6b7280",
                  }}
                >
                  承認されたコメントのみ表示されます
                </span>
              </div>

              {/* 承認済みコメント一覧 */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 12,
                  color: "#374151",
                }}
              >
                {comments.length === 0 ? (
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
                  comments.map((c) => {
                    const commentReplies = replies.filter(
                      (r) => r.comment_id === c.id
                    );
                    return (
                      <div
                        key={c.id}
                        style={{
                          padding: "8px 10px",
                          borderRadius: 10,
                          backgroundColor: "#f9fafb",
                          border: "1px solid #e5e7eb",
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        <p
                          style={{
                            margin: 0,
                            whiteSpace: "pre-wrap",
                          }}
                        >
                          {c.content}
                        </p>
                        <div
                          style={{
                            marginTop: 6,
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            fontSize: 11,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleLikeComment(c.id)}
                            disabled={
                              likingCommentId === c.id ||
                              likedCommentIds.includes(c.id)
                            }
                            style={{
                              padding: "4px 10px",
                              borderRadius: 999,
                              border: likedCommentIds.includes(c.id)
                                ? "1px solid #2563eb"
                                : "1px solid #d1d5db",
                              backgroundColor: likedCommentIds.includes(c.id)
                                ? "#e0f2fe"
                                : "#f9fafb",
                              color: likedCommentIds.includes(c.id)
                                ? "#1d4ed8"
                                : "#374151",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              cursor:
                                likingCommentId === c.id ||
                                likedCommentIds.includes(c.id)
                                  ? "not-allowed"
                                  : "pointer",
                            }}
                          >
                            <span
                              style={{
                                fontSize: 13,
                              }}
                            >
                              👍
                            </span>
                            <span>
                              {likedCommentIds.includes(c.id)
                                ? "いいね済み"
                                : "いいね"}
                            </span>
                          </button>
                          <span
                            style={{
                              color: "#6b7280",
                            }}
                          >
                            高評価 {c.like_count ?? 0}
                          </span>
                        </div>

                        {/* 返信一覧 */}
                        {commentReplies.length > 0 && (
                          <div
                            style={{
                              marginTop: 6,
                              marginLeft: 18,
                              paddingLeft: 10,
                              borderLeft: "2px solid #e5e7eb",
                              display: "flex",
                              flexDirection: "column",
                              gap: 6,
                              fontSize: 11,
                              color: "#4b5563",
                            }}
                          >
                            {commentReplies.map((r) => (
                              <div
                                key={r.id}
                                style={{
                                  backgroundColor: "#f9fafb",
                                  borderRadius: 8,
                                  padding: "6px 8px",
                                }}
                              >
                                <p
                                  style={{
                                    margin: 0,
                                    whiteSpace: "pre-wrap",
                                  }}
                                >
                                  {r.content}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* 返信フォームトグル */}
                        <button
                          type="button"
                          onClick={() => handleToggleReply(c.id)}
                          style={{
                            marginTop: 6,
                            border: "none",
                            background: "transparent",
                            padding: 0,
                            fontSize: 11,
                            color: "#2563eb",
                            cursor: "pointer",
                            alignSelf: "flex-start",
                          }}
                        >
                          {replyOpenIds.includes(c.id)
                            ? "返信フォームを閉じる"
                            : "返信を書く"}
                        </button>

                        {replyOpenIds.includes(c.id) && (
                          <div
                            style={{
                              marginTop: 4,
                              marginLeft: 18,
                              display: "flex",
                              flexDirection: "column",
                              gap: 4,
                            }}
                          >
                            <textarea
                              rows={2}
                              value={replyDrafts[c.id] ?? ""}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [c.id]: e.target.value,
                                }))
                              }
                              placeholder="このコメントへの返信を書く"
                              style={{
                                borderRadius: 8,
                                border: "1px solid #e5e7eb",
                                padding: "6px 8px",
                                fontSize: 11,
                                resize: "vertical",
                              }}
                            />
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "flex-end",
                                gap: 8,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleReply(c.id)}
                                style={{
                                  border: "none",
                                  background: "transparent",
                                  padding: 0,
                                  fontSize: 11,
                                  color: "#6b7280",
                                  cursor: "pointer",
                                }}
                              >
                                キャンセル
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSubmitReply(c.id)}
                                disabled={
                                  replySubmittingId === c.id ||
                                  !(replyDrafts[c.id] ?? "").trim()
                                }
                                style={{
                                  padding: "4px 10px",
                                  borderRadius: 999,
                                  border: "none",
                                  backgroundColor:
                                    replySubmittingId === c.id ||
                                    !(replyDrafts[c.id] ?? "").trim()
                                      ? "#e5e7eb"
                                      : "#2563eb",
                                  color:
                                    replySubmittingId === c.id ||
                                    !(replyDrafts[c.id] ?? "").trim()
                                      ? "#9ca3af"
                                      : "white",
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor:
                                    replySubmittingId === c.id ||
                                    !(replyDrafts[c.id] ?? "").trim()
                                      ? "not-allowed"
                                      : "pointer",
                                }}
                              >
                                {replySubmittingId === c.id
                                  ? "送信中..."
                                  : "返信を送信"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* コメント投稿フォーム */}
              <form
                onSubmit={handleSubmitComment}
                style={{
                  marginTop: 6,
                  borderTop: "1px solid #e5e7eb",
                  paddingTop: 8,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <label
                  style={{
                    fontSize: 12,
                    color: "#4b5563",
                  }}
                >
                  コメントを投稿する（管理者の承認後に表示されます）
                </label>
                <textarea
                  rows={3}
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  placeholder="この動画を視聴して感じたことや質問などを自由に書いてください。"
                  style={{
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    padding: "8px 10px",
                    fontSize: 12,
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
                  <span
                    style={{
                      color: "#9ca3af",
                    }}
                  >
                    不適切な内容は承認されず、表示されません。
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmittingComment || !commentContent.trim()}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 999,
                      border: "none",
                      backgroundColor:
                        isSubmittingComment || !commentContent.trim()
                          ? "#e5e7eb"
                          : "#2563eb",
                      color:
                        isSubmittingComment || !commentContent.trim()
                          ? "#9ca3af"
                          : "white",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor:
                        isSubmittingComment || !commentContent.trim()
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    {isSubmittingComment ? "送信中..." : "コメントを送信"}
                  </button>
                </div>
                {commentMessage && (
                  <p
                    style={{
                      margin: 0,
                      marginTop: 2,
                      fontSize: 11,
                      color: "#16a34a",
                    }}
                  >
                    {commentMessage}
                  </p>
                )}
              </form>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

const navButtonStyle: React.CSSProperties = {
  border: "none",
  background: "transparent",
  padding: 0,
  cursor: "pointer",
  fontSize: 12,
  color: "#4b5563",
};

const tabButtonStyle: React.CSSProperties = {
  border: "none",
  background: "transparent",
  padding: "6px 8px",
  cursor: "pointer",
  color: "#6b7280",
};

const tabActiveStyle: React.CSSProperties = {
  ...tabButtonStyle,
  color: "#111827",
  borderBottom: "2px solid #4f46e5",
};

const chipButtonStyle: React.CSSProperties = {
  padding: "4px 8px",
  borderRadius: 999,
  border: "1px solid #e5e7eb",
  backgroundColor: "#f9fafb",
  fontSize: 11,
  cursor: "pointer",
};