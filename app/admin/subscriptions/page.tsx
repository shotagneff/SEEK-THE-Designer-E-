"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type Role = "student" | "teacher" | "admin";

type SubscriptionRow = {
  user_id: string;
  email: string | null;
  role: Role | null;
  plan_id: string | null;
  status: string | null;
  started_at: string | null;
  current_period_end: string | null;
};

export default function AdminSubscriptionsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<SubscriptionRow[]>([]);
  const [loading, setLoading] = useState(true);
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

      // subscriptions を取得
      const { data: subs, error: subsError } = await supabase
        .from("subscriptions")
        .select("user_id, plan_id, status, started_at, current_period_end")
        .order("started_at", { ascending: false });

      if (subsError) {
        setError(subsError.message);
        setLoading(false);
        return;
      }

      const subsData = (subs ?? []) as Omit<
        SubscriptionRow,
        "email" | "role"
      >[];

      if (subsData.length === 0) {
        setRows([]);
        setLoading(false);
        return;
      }

      // subscriptions の user_id から profiles をまとめて取得
      const userIds = Array.from(new Set(subsData.map((s) => s.user_id)));

      const { data: profiles, error: profError } = await supabase
        .from("profiles")
        .select("id, email, role")
        .in("id", userIds);

      if (profError) {
        setError(profError.message);
        setLoading(false);
        return;
      }

      const profilesMap = new Map<
        string,
        { email: string | null; role: Role | null }
      >();

      for (const p of profiles ?? []) {
        profilesMap.set(p.id as string, {
          email: (p as any).email ?? null,
          role: ((p as any).role as Role | null) ?? null,
        });
      }

      const mapped: SubscriptionRow[] = subsData.map((row) => {
        const prof = profilesMap.get(row.user_id) ?? null;
        return {
          user_id: row.user_id,
          email: prof?.email ?? null,
          role: prof?.role ?? null,
          plan_id: row.plan_id,
          status: row.status,
          started_at: row.started_at,
          current_period_end: row.current_period_end,
        };
      });

      setRows(mapped);
      setLoading(false);
    };

    load();
  }, [router]);

  if (loading) {
    return <main style={{ padding: 16 }}>読み込み中...</main>;
  }

  return (
    <main style={{ maxWidth: 900, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        サブスクリプション一覧
      </h1>
      {error && (
        <p style={{ color: "red", marginBottom: 12 }}>{error}</p>
      )}
      {rows.length === 0 && <p>まだサブスクリプションは登録されていません。</p>}
      {rows.length > 0 && (
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: 13,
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
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: 8 }}>
                Plan
              </th>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: 8 }}>
                Status
              </th>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: 8 }}>
                Started at
              </th>
              <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: 8 }}>
                Current period end
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.user_id}>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                  {r.email ?? "(no email)"}
                </td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                  {r.role ?? "-"}
                </td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                  {r.plan_id ?? "(none)"}
                </td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                  {r.status ?? "(none)"}
                </td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                  {r.started_at ?? "-"}
                </td>
                <td style={{ borderBottom: "1px solid #eee", padding: 8 }}>
                  {r.current_period_end ?? "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
