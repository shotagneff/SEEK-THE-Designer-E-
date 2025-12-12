"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // ログイン成功: ユーザーの role によって遷移先を分岐
    const user = data.user;
    if (!user) {
      // 想定外だが、一応エラー扱いにする
      setError("ユーザー情報の取得に失敗しました。");
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, first_login_completed")
      .eq("id", user.id)
      .maybeSingle();

    const role = profile?.role;
    const firstLoginCompleted = profile?.first_login_completed ?? false;

    // 初回ログイン時はチュートリアル画面へ
    if (!firstLoginCompleted) {
      router.push("/tutorial/welcome");
      setLoading(false);
      return;
    }

    if (role === "teacher") {
      router.push("/teacher");
    } else if (role === "admin") {
      router.push("/admin");
    } else {
      // デフォルトは student 扱い
      router.push("/dashboard");
    }

    setLoading(false);
  };

  return (
    <main style={{ maxWidth: 400, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        ログイン
      </h1>
      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
      >
        <label>
          メールアドレス
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <label>
          パスワード
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          style={{
            marginTop: 8,
            padding: "8px 12px",
            backgroundColor: "black",
            color: "white",
            border: "none",
            cursor: "pointer",
          }}
        >
          {loading ? "送信中..." : "ログイン"}
        </button>
      </form>
      {error && (
        <p style={{ color: "red", marginTop: 12 }}>
          {error}
        </p>
      )}
    </main>
  );
}