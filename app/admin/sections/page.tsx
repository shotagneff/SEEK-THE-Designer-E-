"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabaseClient";

// sections テーブル用の型（DB側に cover_image_url カラムがある前提）
type SectionRow = {
  id: string;
  title: string | null;
  description: string | null;
  order_index: number | null;
  unlock_after_days: number | null;
  cover_image_url: string | null;
};

export default function AdminSectionsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<SectionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editRow, setEditRow] = useState<SectionRow | null>(null);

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

      setRows((data ?? []) as SectionRow[]);
      setLoading(false);
    };

    load();
  }, [router]);

  const startEdit = (row: SectionRow) => {
    setEditRow({ ...row });
  };

  const startCreate = () => {
    setEditRow({
      id: "",
      title: "",
      description: "",
      order_index: (rows.length + 1) as number,
      unlock_after_days: 0,
      cover_image_url: "",
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editRow) return;

    const isNew = !editRow.id;
    setSavingId(isNew ? "new" : editRow.id);
    setError(null);

    const payload = {
      title: editRow.title,
      description: editRow.description,
      order_index: editRow.order_index,
      unlock_after_days: editRow.unlock_after_days,
      cover_image_url: editRow.cover_image_url,
    };

    try {
      if (isNew) {
        const { data, error } = await supabase
          .from("sections")
          .insert(payload)
          .select("id, title, description, order_index, unlock_after_days, cover_image_url")
          .single();

        if (error) throw error;
        setRows((prev) => [...prev, data as SectionRow]);
      } else {
        const { error } = await supabase
          .from("sections")
          .update(payload)
          .eq("id", editRow.id);

        if (error) throw error;

        setRows((prev) =>
          prev.map((r) => (r.id === editRow.id ? { ...r, ...payload } : r))
        );
      }

      setEditRow(null);
    } catch (err: any) {
      setError(err.message ?? "保存に失敗しました");
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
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
                セクション管理（admin専用）
              </h1>
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  margin: 0,
                }}
              >
                受講者に見えるセクション一覧の並び順や解放タイミング、カバー画像をここから調整できます。
              </p>
            </div>
            <button
              type="button"
              onClick={startCreate}
              style={{
                padding: "8px 14px",
                borderRadius: 999,
                border: "none",
                background:
                  "linear-gradient(90deg, #2563eb, #4f46e5)",
                color: "white",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              ＋ 新規セクションを追加
            </button>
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

          {/* セクションカード一覧 */}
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
                marginBottom: 12,
              }}
            >
              <h2
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                }}
              >
                セクション一覧
              </h2>
              <span
                style={{
                  fontSize: 11,
                  color: "#6b7280",
                }}
              >
                全 {rows.length} セクション
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr)",
                gap: 16,
              }}
            >
              {rows.map((r) => (
                <div
                  key={r.id}
                  style={{
                    borderRadius: 16,
                    border: "1px solid #e5e7eb",
                    backgroundColor: "#f9fafb",
                    padding: 12,
                    boxShadow: "0 8px 20px rgba(15,23,42,0.04)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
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
                    <div
                      style={{
                        fontSize: 11,
                        color: "#6b7280",
                      }}
                    >
                      SECTION {r.order_index}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        padding: "2px 8px",
                        borderRadius: 999,
                        backgroundColor: "#eff6ff",
                        color: "#1d4ed8",
                      }}
                    >
                      解放: {r.unlock_after_days ?? 0} 日後
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                    }}
                  >
                    {/* カバー画像サムネイル（簡易） */}
                    <div
                      style={{
                        width: 72,
                        height: 48,
                        borderRadius: 8,
                        backgroundColor: "#e5e7eb",
                        overflow: "hidden",
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 10,
                        color: "#6b7280",
                      }}
                    >
                      {r.cover_image_url ? (
                        // 実際の img ではなく、ここではURLの有無だけでプレースホルダー表示
                        <span
                          style={{
                            padding: "2px 4px",
                            backgroundColor: "rgba(15,23,42,0.6)",
                            color: "white",
                            borderRadius: 4,
                            fontSize: 10,
                          }}
                        >
                          画像URLあり
                        </span>
                      ) : (
                        <span>画像なし</span>
                      )}
                    </div>

                    <div
                      style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        {r.title || "(タイトル未設定)"}
                      </div>
                      {r.description && (
                        <p
                          style={{
                            margin: 0,
                            fontSize: 12,
                            color: "#4b5563",
                          }}
                        >
                          {r.description}
                        </p>
                      )}
                      <div
                        style={{
                          marginTop: 4,
                          fontSize: 11,
                          color: "#9ca3af",
                        }}
                      >
                        cover_image_url: {r.cover_image_url || "(未設定)"}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => startEdit(r)}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 999,
                        border: "1px solid #d1d5db",
                        backgroundColor: "white",
                        cursor: "pointer",
                        fontSize: 12,
                      }}
                    >
                      編集
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 編集フォーム */}
          {editRow && (
            <section
              style={{
                backgroundColor: "white",
                borderRadius: 18,
                padding: 16,
                boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
              }}
            >
              <form
                onSubmit={handleSubmit}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <h2
                  style={{
                    fontSize: 16,
                    fontWeight: "bold",
                    marginBottom: 4,
                  }}
                >
                  {editRow.id ? "セクションを編集" : "新規セクションを追加"}
                </h2>
                <label style={{ fontSize: 13 }}>
                  表示順（order_index）
                  <input
                    type="number"
                    value={editRow.order_index ?? ""}
                    onChange={(e) =>
                      setEditRow({
                        ...editRow,
                        order_index: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                    style={{ width: "100%", padding: 6, marginTop: 2 }}
                  />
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
                    style={{ width: "100%", padding: 6, marginTop: 2 }}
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
                    style={{ width: "100%", padding: 6, marginTop: 2 }}
                  />
                </label>
                <label style={{ fontSize: 13 }}>
                  解放までの日数（unlock_after_days）
                  <input
                    type="number"
                    value={editRow.unlock_after_days ?? ""}
                    onChange={(e) =>
                      setEditRow({
                        ...editRow,
                        unlock_after_days: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                    style={{ width: "100%", padding: 6, marginTop: 2 }}
                  />
                </label>
                <label style={{ fontSize: 13 }}>
                  カバー画像URL（cover_image_url）
                  <input
                    type="text"
                    value={editRow.cover_image_url ?? ""}
                    onChange={(e) =>
                      setEditRow({
                        ...editRow,
                        cover_image_url: e.target.value,
                      })
                    }
                    style={{ width: "100%", padding: 6, marginTop: 2 }}
                  />
                </label>

                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button
                    type="submit"
                    disabled={savingId !== null}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 999,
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
                      borderRadius: 999,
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
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
