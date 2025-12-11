"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type Phase = {
  id: string;
  title: string;
  description: string | null;
  goal: string | null;
  expected_days: number | null;
};

export default function PhaseDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [phase, setPhase] = useState<Phase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const id = params?.id;
      if (!id) return;

      // ログインしていなければ /login へ
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("phases")
        .select("id, title, description, goal, expected_days")
        .eq("id", id)
        .maybeSingle();

      if (error) {
        setError(error.message);
      } else {
        setPhase(data as Phase | null);
      }

      setLoading(false);
    };

    load();
  }, [params, router]);

  if (loading) {
    return <main style={{ padding: 16 }}>読み込み中...</main>;
  }

  if (error || !phase) {
    return (
      <main style={{ padding: 16 }}>
        <p>フェーズ情報の取得に失敗しました。</p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 800, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        {phase.title}
      </h1>
      {phase.description && (
        <p style={{ marginBottom: 16 }}>{phase.description}</p>
      )}

      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: "bold", marginBottom: 8 }}>
          このフェーズのゴール
        </h2>
        <p style={{ fontSize: 14 }}>
          {phase.goal ?? "（ゴールは未設定です）"}
        </p>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: "bold", marginBottom: 8 }}>
          想定期間
        </h2>
        <p style={{ fontSize: 14 }}>
          {phase.expected_days != null
            ? `約 ${phase.expected_days} 日`
            : "（想定期間は未設定です）"}
        </p>
      </section>

      <section style={{ display: "flex", gap: 12 }}>
        <button
          type="button"
          style={{
            padding: "8px 12px",
            backgroundColor: "black",
            color: "white",
            border: "none",
            cursor: "pointer",
          }}
        >
          課題を見る
        </button>
        <button
          type="button"
          style={{
            padding: "8px 12px",
            border: "1px solid #ccc",
            backgroundColor: "white",
            cursor: "pointer",
          }}
        >
          課題を提出する
        </button>
      </section>
    </main>
  );
}
