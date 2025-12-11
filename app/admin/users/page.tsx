"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

 type Role = "student" | "teacher" | "admin";

 type Profile = {
  id: string;
  email: string | null;
  role: Role | null;
};

export default function AdminUsersPage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      // まず admin かどうかチェック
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

      // ユーザー一覧取得
      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, role")
        .order("created_at", { ascending: true });

      if (error) {
        setError(error.message);
      } else {
        setProfiles((data ?? []) as Profile[]);
      }

      setLoading(false);
    };

    load();
  }, [router]);

  const handleRoleChange = (id: string, role: Role) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, role } : p))
    );
  };

  const handleSave = async (profile: Profile) => {
    if (!profile.role) return;
    setSavingId(profile.id);
    setError(null);

    const { error } = await supabase
      .from("profiles")
      .update({ role: profile.role })
      .eq("id", profile.id);

    if (error) {
      setError("ロール更新に失敗しました: " + error.message);
    }

    setSavingId(null);
  };

  if (loading) {
    return <main style={{ padding: 16 }}>読み込み中...</main>;
  }

  return (
    <main style={{ maxWidth: 800, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        ユーザー管理（ロール変更）
      </h1>
      {error && (
        <p style={{ color: "red", marginBottom: 12 }}>{error}</p>
      )}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: 14,
        }}
      >
        <thead>
          <tr>
            <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: 8 }}>
              Email
            </th>
            <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: 8 }}>
              Role
            </th>
            <th style={{ borderBottom: "1px solid #ccc", padding: 8 }}></th>
          </tr>
        </thead>
        <tbody>
          {profiles.map((p) => (
            <tr key={p.id}>
              <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                {p.email ?? "(no email)"}
              </td>
              <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                <select
                  value={p.role ?? "student"}
                  onChange={(e) =>
                    handleRoleChange(p.id, e.target.value as Role)
                  }
                  style={{ padding: 4 }}
                >
                  <option value="student">student</option>
                  <option value="teacher">teacher</option>
                  <option value="admin">admin</option>
                </select>
              </td>
              <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                <button
                  onClick={() => handleSave(p)}
                  disabled={savingId === p.id}
                  style={{
                    padding: "4px 8px",
                    backgroundColor: "black",
                    color: "white",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {savingId === p.id ? "保存中..." : "保存"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
