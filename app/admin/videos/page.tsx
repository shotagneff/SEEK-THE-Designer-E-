"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabaseClient";

// videos テーブル用の型（DB側に video_url カラムがある前提）
type VideoRow = {
  id: string;
  section_id: string | null;
  title: string | null;
  description: string | null;
  duration_sec: number | null;
  order_index: number | null;
  video_url: string | null;
};

type SectionOption = {
  id: string;
  title: string | null;
  order_index: number | null;
};

export default function AdminVideosPage() {
  const router = useRouter();
  const [rows, setRows] = useState<VideoRow[]>([]);
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editRow, setEditRow] = useState<VideoRow | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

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

      const [{ data: videos, error: vErr }, { data: secs, error: sErr }] =
        await Promise.all([
          supabase
            .from("videos")
            .select(
              "id, section_id, title, description, duration_sec, order_index, video_url"
            )
            .order("created_at", { ascending: true }),
          supabase
            .from("sections")
            .select("id, title, order_index")
            .order("order_index", { ascending: true }),
        ]);

      if (vErr) {
        setError(vErr.message);
        setLoading(false);
        return;
      }
      if (sErr) {
        setError(sErr.message);
        setLoading(false);
        return;
      }

      setRows((videos ?? []) as VideoRow[]);
      setSections((secs ?? []) as SectionOption[]);
      setLoading(false);
    };

    load();
  }, [router]);

  const startEdit = (row: VideoRow) => {
    setEditRow({ ...row });
  };

  const startCreate = () => {
    setEditRow({
      id: "",
      section_id: sections[0]?.id ?? null,
      title: "",
      description: "",
      duration_sec: null,
      order_index: (rows.length + 1) as number,
      video_url: "",
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editRow) return;

    const isNew = !editRow.id;
    setSavingId(isNew ? "new" : editRow.id);
    setError(null);

    const payload = {
      section_id: editRow.section_id,
      title: editRow.title,
      description: editRow.description,
      duration_sec: editRow.duration_sec,
      order_index: editRow.order_index,
      video_url: editRow.video_url,
    };

    try {
      if (isNew) {
        const { data, error } = await supabase
          .from("videos")
          .insert(payload)
          .select(
            "id, section_id, title, description, duration_sec, order_index, video_url"
          )
          .single();

        if (error) throw error;
        setRows((prev) => [...prev, data as VideoRow]);
      } else {
        const { error } = await supabase
          .from("videos")
          .update(payload)
          .eq("id", editRow.id);

        if (error) throw error;

        setRows((prev) =>
          prev.map((r) => (r.id === editRow.id ? { ...r, ...payload } : r))
        );
      }

      setEditRow(null);
    } catch (err: any) {
      const msg: string = err?.message ?? "";

      if (
        msg.includes(
          'null value in column "order_index" of relation "videos" violates not-null constraint'
        )
      ) {
        setError(
          "必須項目の一部が未入力のため、動画を保存できませんでした。入力欄に抜けがないか確認してから、もう一度保存してください。"
        );
      } else {
        setError(msg || "保存に失敗しました");
      }
    } finally {
      setSavingId(null);
    }
  };

  const renderContent = () => {
    // セクション順 → 動画順でソート
    const sortedRows = [...rows].sort((a, b) => {
      const secA = sections.find((s) => s.id === a.section_id) ?? null;
      const secB = sections.find((s) => s.id === b.section_id) ?? null;

      const secOrderA = secA?.order_index ?? 9999;
      const secOrderB = secB?.order_index ?? 9999;

      if (secOrderA !== secOrderB) return secOrderA - secOrderB;

      const orderA = a.order_index ?? 9999;
      const orderB = b.order_index ?? 9999;
      return orderA - orderB;
    });

    // tbody に入れる行を、セクション見出し行＋動画行で構築
    const bodyRows = [] as any[];
    let lastSectionKey: string | null = null;

    sortedRows.forEach((r) => {
      const sec = sections.find((s) => s.id === r.section_id) ?? null;
      const sectionKey = sec?.id ?? "__unassigned";
      const sectionLabel = sec
        ? `セクション #${sec.order_index ?? "-"} ${sec.title ?? "(no title)"}`
        : "未割り当ての動画";

      if (sectionKey !== lastSectionKey) {
        bodyRows.push(
          <tr
            key={`section-header-${sectionKey}`}
            style={{
              backgroundColor: "#f9fafb",
            }}
          >
            <td
              colSpan={6}
              style={{
                padding: 8,
                fontSize: 12,
                fontWeight: 600,
                color: "#4b5563",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              {sectionLabel}
            </td>
          </tr>
        );
        lastSectionKey = sectionKey;
      }

      bodyRows.push(
        <tr key={r.id}>
          <td style={{ borderBottom: "1px solid #f3f4f6", padding: 10 }}>
            {r.order_index ?? "-"}
          </td>
          <td
            style={{
              borderBottom: "1px solid #f3f4f6",
              padding: 10,
              fontSize: 12,
              color: "#4b5563",
              maxWidth: 220,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {sec
              ? `#${sec.order_index ?? "-"} ${sec.title ?? "(no title)"}`
              : "(未割当)"}
          </td>
          <td style={{ borderBottom: "1px solid #f3f4f6", padding: 10 }}>
            {r.title}
          </td>
          <td style={{ borderBottom: "1px solid #f3f4f6", padding: 10 }}>
            {r.duration_sec ?? "-"}
          </td>
          <td
            style={{
              borderBottom: "1px solid #f3f4f6",
              padding: 10,
              maxWidth: 220,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {r.video_url}
          </td>
          <td style={{ borderBottom: "1px solid #f3f4f6", padding: 10 }}>
            <button
              type="button"
              onClick={() => startEdit(r)}
              style={{
                padding: "4px 8px",
                borderRadius: 4,
                border: "1px solid #ccc",
                backgroundColor: "white",
                cursor: "pointer",
                fontSize: 12,
              }}
            >
              編集
            </button>
          </td>
        </tr>
      );
    });

    return (
      <>
        <h1
          style={{
            fontSize: 22,
            fontWeight: 700,
            marginBottom: 12,
          }}
        >
          動画管理（admin専用）
        </h1>
        {error && (
          <p style={{ color: "red", marginBottom: 12 }}>{error}</p>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
            gap: 8,
          }}
        >
          <button
            type="button"
            onClick={startCreate}
            style={{
              padding: "6px 10px",
              borderRadius: 4,
              border: "1px solid #ccc",
              backgroundColor: "#f9fafb",
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            ＋ 新規動画を追加
          </button>

          {/* ハンバーガー（スマホ用） */}
          <button
            type="button"
            className="sidebar-mobile-toggle"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="メニューを開く"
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
        </div>

        <div
          style={{
            width: "100%",
            overflowX: "auto",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13,
              minWidth: 600,
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: "#f9fafb",
                }}
              >
                <th
                  style={{ borderBottom: "1px solid #e5e7eb", padding: 10 }}
                >
                  並び順
                </th>
                <th
                  style={{ borderBottom: "1px solid #e5e7eb", padding: 10 }}
                >
                  セクション
                </th>
                <th
                  style={{ borderBottom: "1px solid #e5e7eb", padding: 10 }}
                >
                  タイトル
                </th>
                <th
                  style={{ borderBottom: "1px solid #e5e7eb", padding: 10 }}
                >
                  duration(sec)
                </th>
                <th
                  style={{ borderBottom: "1px solid #e5e7eb", padding: 10 }}
                >
                  動画URL
                </th>
                <th
                  style={{ borderBottom: "1px solid #e5e7eb", padding: 10 }}
                >
                  操作
                </th>
              </tr>
            </thead>
            <tbody>{bodyRows}</tbody>
          </table>
        </div>

        {editRow && (
          <form
            onSubmit={handleSubmit}
            style={{
              marginTop: 20,
              padding: 16,
              borderRadius: 10,
              border: "1px solid #e5e7eb",
              backgroundColor: "#ffffff",
              boxShadow: "0 8px 24px rgba(15,23,42,0.06)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: "bold", marginBottom: 4 }}>
              {editRow.id ? "動画を編集" : "新規動画を追加"}
            </h2>

          <label style={{ fontSize: 13 }}>
            セクション
            <select
              value={editRow.section_id ?? ""}
              onChange={(e) =>
                setEditRow({
                  ...editRow,
                  section_id: e.target.value || null,
                })
              }
              style={{
                width: "100%",
                padding: 8,
                marginTop: 4,
                borderRadius: 6,
                border: "1px solid #d1d5db",
                backgroundColor: "#ffffff",
                fontSize: 13,
              }}
            >
              <option value="">(未割当)</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {`#${s.order_index ?? "-"} ${s.title ?? "(no title)"}`}
                </option>
              ))}
            </select>
          </label>

          <label style={{ fontSize: 13 }}>
            タイトル
            <input
              type="text"
              value={editRow.title ?? ""}
              onChange={(e) =>
                setEditRow({
                  ...editRow,
                  title: e.target.value,
                })
              }
              style={{
                width: "100%",
                padding: 8,
                marginTop: 4,
                borderRadius: 6,
                border: "1px solid #d1d5db",
                backgroundColor: "#ffffff",
                fontSize: 13,
              }}
            />
          </label>

          <label style={{ fontSize: 13 }}>
            説明
            <textarea
              value={editRow.description ?? ""}
              onChange={(e) =>
                setEditRow({
                  ...editRow,
                  description: e.target.value,
                })
              }
              rows={3}
              style={{
                width: "100%",
                padding: 8,
                marginTop: 4,
                borderRadius: 6,
                border: "1px solid #d1d5db",
                backgroundColor: "#ffffff",
                fontSize: 13,
                resize: "vertical",
              }}
            />
          </label>

          <label style={{ fontSize: 13 }}>
            動画の並び順（セクション内）
            <input
              type="number"
              value={editRow.order_index ?? ""}
              onChange={(e) =>
                setEditRow({
                  ...editRow,
                  order_index: e.target.value ? Number(e.target.value) : null,
                })
              }
              style={{
                width: "100%",
                padding: 8,
                marginTop: 4,
                borderRadius: 6,
                border: "1px solid #d1d5db",
                backgroundColor: "#ffffff",
                fontSize: 13,
              }}
            />
          </label>

          <label style={{ fontSize: 13 }}>
            動画の長さ（秒）
            <input
              type="number"
              value={editRow.duration_sec ?? ""}
              onChange={(e) =>
                setEditRow({
                  ...editRow,
                  duration_sec: e.target.value
                    ? Number(e.target.value)
                    : null,
                })
              }
              style={{
                width: "100%",
                padding: 8,
                marginTop: 4,
                borderRadius: 6,
                border: "1px solid #d1d5db",
                backgroundColor: "#ffffff",
                fontSize: 13,
              }}
            />
            <div
              style={{
                marginTop: 4,
                fontSize: 11,
                color: "#6b7280",
              }}
            >
              例）1分30秒の動画なら <code>90</code> と入力します。
            </div>
          </label>

          <label style={{ fontSize: 13 }}>
            動画URL（video_url）
            <input
              type="text"
              value={editRow.video_url ?? ""}
              onChange={(e) =>
                setEditRow({
                  ...editRow,
                  video_url: e.target.value,
                })
              }
              style={{
                width: "100%",
                padding: 8,
                marginTop: 4,
                borderRadius: 6,
                border: "1px solid #d1d5db",
                backgroundColor: "#ffffff",
                fontSize: 13,
              }}
            />
          </label>

          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button
              type="submit"
              disabled={savingId !== null}
              style={{
                padding: "6px 12px",
                borderRadius: 4,
                border: "none",
                backgroundColor: "black",
                color: "white",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              {savingId ? "保存中..." : "保存"}
            </button>
            <button
              type="button"
              onClick={() => setEditRow(null)}
              style={{
                padding: "6px 12px",
                borderRadius: 4,
                border: "1px solid #ccc",
                backgroundColor: "white",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              キャンセル
            </button>
          </div>
        </form>
        )}
      </>
    );
  };

  if (loading) {
    return (
      <>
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

  return (
    <>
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
          <div style={{ flex: 1 }}>{renderContent()}</div>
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
