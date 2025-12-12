"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [designerExperience, setDesignerExperience] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [plan, setPlan] = useState<"free" | "paid">("free");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // 1) Supabase Auth でユーザー作成
    const { data: signUpData, error: signUpError } =
      await supabase.auth.signUp({
        email,
        password,
      });

    if (signUpError || !signUpData.user) {
      setError(signUpError?.message || "ユーザー登録に失敗しました。");
      setLoading(false);
      return;
    }

    const user = signUpData.user;

    // 2) profiles テーブルにプロフィール情報を保存（既存なら更新）
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email,
          name,
          username,
          designer_experience: designerExperience,
          plan,
          first_login_completed: false,
          role: "student",
        },
        { onConflict: "id" }
      );

    if (profileError) {
      setError(profileError.message || "プロフィール情報の保存に失敗しました。");
      setLoading(false);
      return;
    }

    setDone(true);
    setLoading(false);
  };

  if (done) {
    return (
      <main style={{ maxWidth: 520, margin: "40px auto", padding: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
          登録が完了しました
        </h1>
        <p style={{ fontSize: 14, marginBottom: 16 }}>
          ご登録ありがとうございます。ログイン情報をお送りしたメールをご確認のうえ、
          ログインページからサインインしてください。
        </p>
        <button
          type="button"
          onClick={() => router.push("/login")}
          style={{
            padding: "8px 12px",
            backgroundColor: "black",
            color: "white",
            border: "none",
            cursor: "pointer",
          }}
        >
          ログインページへ移動
        </button>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 520, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        新規登録
      </h1>
      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
      >
        <label>
          氏名
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <label>
          ユーザー名
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          />
        </label>
        <label>
          デザイナー歴
          <select
            value={designerExperience}
            onChange={(e) => setDesignerExperience(e.target.value)}
            required
            style={{ width: "100%", padding: 8, marginTop: 4 }}
          >
            <option value="" disabled>
              選択してください
            </option>
            <option value="半年以内">半年以内</option>
            <option value="半年～1年">半年～1年</option>
            <option value="1年～2年">1年～2年</option>
            <option value="2年～5年">2年～5年</option>
            <option value="5年～10年">5年～10年</option>
            <option value="10年以上">10年以上</option>
          </select>
        </label>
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

        <section
          style={{
            marginTop: 8,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <h2 style={{ fontSize: 13, margin: 0 }}>プランを選択</h2>
          <p
            style={{
              fontSize: 12,
              color: "#6b7280",
              margin: 0,
              marginBottom: 4,
            }}
          >
            まずは無料プランでセクション1から始めることも、有料プランで全セクションを解放することもできます。
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(0, 1fr))",
              gap: 8,
            }}
          >
            {/* 無料プランカード */}
            <button
              type="button"
              onClick={() => setPlan("free")}
              style={{
                textAlign: "left",
                padding: 12,
                borderRadius: 12,
                border:
                  plan === "free" ? "2px solid #111827" : "1px solid #e5e7eb",
                backgroundColor: plan === "free" ? "#f9fafb" : "#ffffff",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 4,
                }}
              >
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  無料プラン
                </div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>¥0 / 月</div>
              </div>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  fontSize: 12,
                  color: "#4b5563",
                }}
              >
                <li>・セクション1まで受講可能</li>
                <li>・まずはお試しで学習を始めたい方向け</li>
              </ul>
            </button>

            {/* 有料プランカード */}
            <button
              type="button"
              onClick={() => setPlan("paid")}
              style={{
                textAlign: "left",
                padding: 12,
                borderRadius: 12,
                border:
                  plan === "paid" ? "2px solid #111827" : "1px solid #e5e7eb",
                backgroundColor: plan === "paid" ? "#f9fafb" : "#ffffff",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 4,
                }}
              >
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  有料プラン
                </div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>¥X,XXX / 月</div>
              </div>
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: 0,
                  fontSize: 12,
                  color: "#4b5563",
                }}
              >
                <li>・全セクション解放</li>
                <li>・本格的に学習を進めたい方向け</li>
              </ul>
            </button>
          </div>
        </section>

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
          {loading ? "送信中..." : "登録する"}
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
