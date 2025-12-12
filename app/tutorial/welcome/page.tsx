"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

const TOTAL_STEPS = 6; // 0〜6 で7画面

export default function TutorialWelcomePage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const progressPercent = Math.round((step / TOTAL_STEPS) * 100);

  // 初期表示時にログインユーザーと既存の学習目標を取得
  useEffect(() => {
    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      setUserId(user.id);

      const { data: profile } = await supabase
        .from("profiles")
        .select("learning_goal")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.learning_goal) {
        setGoal(profile.learning_goal as string);
      }
    };

    loadProfile();
  }, []);

  const saveGoalAndComplete = async () => {
    if (!userId) return;

    setSaving(true);
    setSaveError(null);

    const updates: Record<string, unknown> = {
      first_login_completed: true,
    };

    const trimmedGoal = goal.trim();
    if (trimmedGoal.length > 0) {
      updates.learning_goal = trimmedGoal;
    }

    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", userId);

    if (error) {
      setSaveError("チュートリアル情報の保存に失敗しました。時間をおいて再度お試しください。");
    }

    setSaving(false);
  };

  const goNext = () => {
    setStep((prev) => Math.min(prev + 1, TOTAL_STEPS));
  };

  const goPrev = () => {
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSkip = () => {
    // いったんスキップ → 動画一覧へ
    router.push("/sections");
  };

  const handleFinishToVideos = async () => {
    // 念のため完了時にもフラグ更新を試みる
    await saveGoalAndComplete();
    router.push("/sections");
  };

  const handleNext = async () => {
    // STEP5 → STEP6 に進むタイミングでプロフィールを更新
    if (step === 5) {
      await saveGoalAndComplete();
    }
    goNext();
  };

  return (
    <main
      style={{
        maxWidth: 960,
        margin: "32px auto",
        padding: "24px 24px 40px",
        borderRadius: 24,
        background:
          "radial-gradient(circle at 0% 0%, #dbeafe, transparent 55%), radial-gradient(circle at 100% 100%, #fee2e2, transparent 55%), linear-gradient(145deg, #eff6ff, #fdf2ff)",
        boxShadow: "0 24px 60px rgba(15,23,42,0.18)",
      }}
    >
      {/* ヘッダー相当 */}
      <header
        style={{
          marginBottom: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 999,
              background:
                "linear-gradient(135deg, #2563eb, #38bdf8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            S
          </div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: 0.4,
            }}
          >
            SEEK THE Designer
          </div>
        </div>
        <div
          style={{
            fontSize: 12,
            color: "#6b7280",
            padding: "4px 10px",
            borderRadius: 999,
            backgroundColor: "rgba(15,23,42,0.04)",
          }}
        >
          受講前チュートリアル
        </div>
      </header>

      {/* 進捗表示 */}
      <section
        style={{
          marginBottom: 16,
          padding: 14,
          borderRadius: 16,
          background:
            "linear-gradient(135deg, rgba(239,246,255,0.96), rgba(224,242,254,0.96))",
          border: "1px solid #bfdbfe",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 6,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600 }}>
            受講前チュートリアル（約3分で完了）
          </span>
          <span style={{ fontSize: 11, color: "#6b7280" }}>
            {progressPercent}% 完了
          </span>
        </div>
        <div
          style={{
            width: "100%",
            height: 6,
            borderRadius: 999,
            backgroundColor: "#e5e7eb",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${progressPercent}%`,
              height: "100%",
              borderRadius: 999,
              background: "linear-gradient(90deg,#2563eb,#38bdf8)",
              transition: "width 160ms ease-out",
            }}
          />
        </div>
      </section>

      {/* メインコンテンツ：ステップごとの中身 */}
      <section
        style={{
          borderRadius: 20,
          border: "1px solid #e5e7eb",
          padding: 20,
          backgroundColor: "#ffffff",
          boxShadow: "0 20px 45px rgba(15,23,42,0.12)",
          minHeight: 340,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {step === 0 && <StepIntro onStart={goNext} />}
        {step === 1 && <StepUsage />}
        {step === 2 && <StepHowToWatch />}
        {step === 3 && <StepAssignments />}
        {step === 4 && <StepCommunity />}
        {step === 5 && <StepGoal goal={goal} setGoal={setGoal} />}
        {step === 6 && <StepComplete goal={goal} />}
      </section>

      {/* フッターのナビゲーションボタン */}
      <footer
        style={{
          marginTop: 16,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
        }}
      >
        <button
          type="button"
          onClick={handleSkip}
          style={{
            background: "transparent",
            border: "none",
            padding: 4,
            fontSize: 12,
            color: "#6b7280",
            textDecoration: "underline",
            cursor: "pointer",
          }}
        >
          スキップして動画一覧へ
        </button>

        <div style={{ display: "flex", gap: 8 }}>
          {step > 0 && step < 6 && (
            <button
              type="button"
              onClick={goPrev}
              style={{
                padding: "8px 12px",
                borderRadius: 999,
                border: "1px solid #e5e7eb",
                backgroundColor: "#ffffff",
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              戻る
            </button>
          )}

          {step < 5 && (
            <button
              type="button"
              onClick={handleNext}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                border: "none",
                background:
                  "linear-gradient(90deg, rgba(37,99,235,1), rgba(59,130,246,1))",
                color: "white",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {step === 0 ? "チュートリアルをはじめる" : "次へ"}
            </button>
          )}

          {step === 5 && (
            <button
              type="button"
              onClick={handleNext}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                border: "none",
                background:
                  "linear-gradient(90deg, rgba(37,99,235,1), rgba(59,130,246,1))",
                color: "white",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              目標を確認する
            </button>
          )}

          {step === 6 && (
            <button
              type="button"
              onClick={handleFinishToVideos}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                border: "none",
                background:
                  "linear-gradient(90deg, rgba(37,99,235,1), rgba(59,130,246,1))",
                color: "white",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              動画一覧へすすむ
            </button>
          )}
        </div>
      </footer>
      {saveError && (
        <p
          style={{
            marginTop: 8,
            fontSize: 12,
            color: "#b91c1c",
          }}
        >
          {saveError}
        </p>
      )}
    </main>
  );
}

function StepIntro({ onStart }: { onStart: () => void }) {
  return (
    <>
      <p style={{ fontSize: 11, color: "#6b7280", margin: 0 }}>
        プレコースチュートリアルスタート画面
      </p>
      <h1
        style={{
          fontSize: 22,
          fontWeight: 800,
          margin: 0,
          marginTop: 4,
          marginBottom: 4,
        }}
      >
        受講前チュートリアル（約3分で完了）
      </h1>
      <p
        style={{
          fontSize: 13,
          color: "#4b5563",
          margin: 0,
          marginBottom: 12,
        }}
      >
        あなたが最短で成果を出すために、学び方のコツ・仕組みをご案内します。
        このチュートリアルは約3分で完了します。
      </p>

      <div
        style={{
          marginTop: 4,
          borderRadius: 14,
          backgroundColor: "#f9fafb",
          border: "1px solid #e5e7eb",
          padding: 12,
          fontSize: 12,
          color: "#4b5563",
        }}
      >
        <p style={{ margin: 0, marginBottom: 4, fontWeight: 600 }}>
          このチュートリアルでわかること
        </p>
        <ul
          style={{
            margin: 0,
            paddingLeft: 16,
          }}
        >
          <li>学習の全体像（章・セクション・動画・課題の流れ）</li>
          <li>動画の見方・メモの取り方のコツ</li>
          <li>課題提出やコミュニティ活用のイメージ</li>
        </ul>
      </div>
    </>
  );
}

function StepUsage() {
  return (
    <>
      <p style={{ fontSize: 12, color: "#6b7280", margin: 0 }}>STEP 1 / 5</p>
      <h2
        style={{
          fontSize: 20,
          fontWeight: 700,
          margin: 0,
          marginBottom: 8,
        }}
      >
        この講座の使い方
      </h2>
      <p style={{ fontSize: 13, color: "#4b5563", margin: 0 }}>
        章・セクション・動画・課題の構造や、15日ごとの解放設計についてご案内します。
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          marginTop: 12,
        }}
      >
        {/* カード1: 動画視聴＋AI相談のイメージ */}
        <div
          style={{
            borderRadius: 14,
            backgroundColor: "#ffffff",
            border: "1px solid #e5e7eb",
            boxShadow: "0 10px 24px rgba(148,163,184,0.25)",
            padding: 12,
            fontSize: 12,
          }}
        >
          <div
            style={{
              marginBottom: 8,
              fontWeight: 600,
            }}
          >
            動画視聴とAI相談（成果につながる見方）
          </div>

          <div
            style={{
              position: "relative",
              borderRadius: 12,
              background:
                "linear-gradient(135deg,#111827,#374151)",
              padding: 14,
              marginBottom: 8,
            }}
          >
            <div
              style={{
                height: 80,
                borderRadius: 8,
                background:
                  "linear-gradient(135deg,#020617,#1f2937)",
                marginBottom: 10,
              }}
            />

            {/* 再生バー */}
            <div
              style={{
                height: 4,
                borderRadius: 999,
                backgroundColor: "#4b5563",
                marginBottom: 8,
              }}
            />

            <div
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
                  gap: 6,
                }}
              >
                <div
                  style={{
                    padding: "2px 8px",
                    borderRadius: 999,
                    backgroundColor: "#020617",
                    color: "#f9fafb",
                    fontSize: 10,
                  }}
                >
                  1.5x
                </div>
              </div>
            </div>

            {/* AI 相談の吹き出し */}
            <div
              style={{
                position: "absolute",
                right: 12,
                top: 26,
                borderRadius: 999,
                background:
                  "linear-gradient(90deg,#2563eb,#3b82f6)",
                color: "#ffffff",
                fontSize: 11,
                padding: "6px 10px",
                boxShadow: "0 10px 24px rgba(37,99,235,0.6)",
              }}
            >
              ここでAI相談できます
            </div>
          </div>

          <p style={{ margin: 0, color: "#4b5563" }}>
            アウトプットを前提に視聴しましょう。疑問点はすぐにAIに相談しながら、自分のケースに置き換えて考えていきます。
          </p>
        </div>

        {/* カード2: 学習パスの構造 */}
        <div
          style={{
            borderRadius: 14,
            backgroundColor: "#ffffff",
            border: "1px solid #e5e7eb",
            boxShadow: "0 8px 20px rgba(148,163,184,0.18)",
            padding: 12,
            fontSize: 12,
          }}
        >
          <div
            style={{
              marginBottom: 6,
              height: 72,
              borderRadius: 10,
              background:
                "linear-gradient(135deg, #bfdbfe, #e0f2fe)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              color: "#1e3a8a",
              fontWeight: 600,
            }}
          >
            章 → セクション → 動画 → 課題
          </div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>学習パスの構造</div>
          <p style={{ margin: 0, color: "#4b5563" }}>
            学習は「章 → セクション → 動画 → 課題」の順に進みます。動画を見たら、すぐに自分のプロジェクトに落とし込む課題に取り組みます。
          </p>
        </div>

        {/* カード3: 15日ごとの解放＋ロードマップ */}
        <div
          style={{
            borderRadius: 14,
            backgroundColor: "#ffffff",
            border: "1px solid #e5e7eb",
            boxShadow: "0 8px 20px rgba(148,163,184,0.18)",
            padding: 12,
            fontSize: 12,
          }}
        >
          <div
            style={{
              marginBottom: 6,
              height: 72,
              borderRadius: 10,
              background:
                "linear-gradient(135deg, #fde68a, #ffedd5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              color: "#92400e",
              fontWeight: 600,
            }}
          >
            15日ごとに少しずつ解放
          </div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>
            15日ごとの解放と育成ロードマップ
          </div>
          <p style={{ margin: 0, color: "#4b5563" }}>
            知識を定着させるために、新しい章は15日ごとに解放されます。「思考 → 設計 → デザイン → 提案」の順に、着実にスキルを積み上げていきましょう。
          </p>
        </div>
      </div>
    </>
  );
}

function StepHowToWatch() {
  return (
    <>
      <p style={{ fontSize: 12, color: "#6b7280", margin: 0 }}>STEP 2 / 5</p>
      <section
        style={{
          marginTop: 4,
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid #e5e7eb",
          background:
            "linear-gradient(135deg,#eff6ff,#e0f2fe)",
        }}
      >
        <div
          style={{
            padding: "14px 16px 12px",
            background:
              "linear-gradient(135deg,#eff6ff,#e0f2fe)",
          }}
        >
          <div
            style={{
              fontSize: 11,
              letterSpacing: 0.4,
              color: "#6b7280",
              marginBottom: 4,
            }}
          >
            SEEK THE Designer
          </div>
          <h2
            style={{
              fontSize: 20,
              fontWeight: 700,
              margin: 0,
              marginBottom: 4,
            }}
          >
            動画の見方・メモの取り方
          </h2>
          <p
            style={{
              fontSize: 13,
              color: "#4b5563",
              margin: 0,
            }}
          >
            ただ「見るだけ」ではなく、アウトプット前提で視聴することで学習効率が大きく変わります。
          </p>
        </div>
        <div
          style={{
            padding: 14,
            borderTop: "1px solid #e5e7eb",
            backgroundColor: "#ffffff",
            fontSize: 12,
          }}
        >
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              color: "#4b5563",
            }}
          >
            <li>・再生速度を調整しながら、自分のペースで視聴しましょう。</li>
            <li>
              ・「あとで実践したいポイント」は必ずメモし、実案件や自分のプロジェクトにどう活かすかを書き添えます。
            </li>
            <li>
              ・わからない点や迷いがあるときは、AI チャットにドラフトを投げて相談してみましょう。
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}

function StepAssignments() {
  return (
    <>
      <p style={{ fontSize: 12, color: "#6b7280", margin: 0 }}>STEP 3 / 5</p>
      <section
        style={{
          marginTop: 4,
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid #e5e7eb",
          background:
            "linear-gradient(135deg,#eef2ff,#e0f2fe)",
        }}
      >
        <div
          style={{
            padding: "14px 16px 12px",
            background:
              "linear-gradient(135deg,#eef2ff,#e0f2fe)",
          }}
        >
          <div
            style={{
              fontSize: 11,
              letterSpacing: 0.4,
              color: "#6b7280",
              marginBottom: 4,
            }}
          >
            SEEK THE Designer
          </div>
          <h2
            style={{
              fontSize: 20,
              fontWeight: 700,
              margin: 0,
              marginBottom: 4,
            }}
          >
            課題提出の流れ
          </h2>
          <p
            style={{
              fontSize: 13,
              color: "#4b5563",
              margin: 0,
            }}
          >
            各セクションには、学んだ内容を自分のケースに落とし込むための課題があります。
          </p>
        </div>
        <div
          style={{
            padding: 14,
            borderTop: "1px solid #e5e7eb",
            backgroundColor: "#ffffff",
            fontSize: 12,
          }}
        >
          <p style={{ margin: 0, marginBottom: 6, fontWeight: 600 }}>
            提出 → フィードバック → 改善、のサイクル
          </p>
          <p style={{ margin: 0, color: "#4b5563" }}>
            課題のドラフト段階から AI やメンターに相談しながらブラッシュアップしていくことで、実務レベルのアウトプットに近づけていきます。
            完成した課題は、そのままポートフォリオとして活用できます。
          </p>
        </div>
      </section>
    </>
  );
}

function StepCommunity() {
  return (
    <>
      <p style={{ fontSize: 12, color: "#6b7280", margin: 0 }}>STEP 4 / 5</p>
      <section
        style={{
          marginTop: 4,
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid #e5e7eb",
          background:
            "linear-gradient(135deg,#ecfeff,#e5e7ff)",
        }}
      >
        <div
          style={{
            padding: "14px 16px 12px",
            background:
              "linear-gradient(135deg,#ecfeff,#e5e7ff)",
          }}
        >
          <div
            style={{
              fontSize: 11,
              letterSpacing: 0.4,
              color: "#6b7280",
              marginBottom: 4,
            }}
          >
            SEEK THE Designer
          </div>
          <h2
            style={{
              fontSize: 20,
              fontWeight: 700,
              margin: 0,
              marginBottom: 4,
            }}
          >
            コミュニティでの関わり方（任意）
          </h2>
          <p
            style={{
              fontSize: 13,
              color: "#4b5563",
              margin: 0,
            }}
          >
            参加しているメンバー同士で、学びや気づきをシェアしながら成長していきましょう。
          </p>
        </div>
        <div
          style={{
            padding: 14,
            borderTop: "1px solid #e5e7eb",
            backgroundColor: "#ffffff",
            fontSize: 12,
          }}
        >
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              color: "#4b5563",
            }}
          >
            <li>・わからないことは、まず自分で調べてから質問しましょう。</li>
            <li>・フィードバックは「相手の成長を助ける」視点で、具体的に伝えます。</li>
            <li>
              ・初投稿の例：
              「はじめまして、○○です。今は△△の案件に取り組んでいて、□□なスキルを伸ばしたくて参加しました。」
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}

function StepGoal({
  goal,
  setGoal,
}: {
  goal: string;
  setGoal: (value: string) => void;
}) {
  return (
    <>
      <h2
        style={{
          fontSize: 20,
          fontWeight: 700,
          margin: 0,
          marginBottom: 8,
        }}
      >
        あなたに最初にやってほしいこと
      </h2>
      <p
        style={{
          fontSize: 13,
          color: "#4b5563",
          margin: 0,
          marginBottom: 8,
        }}
      >
        効率的な学習のために、あなたの最初の目標を1行で設定しましょう。
        後からマイページでいつでも変更できます。
      </p>

      <label style={{ fontSize: 12, color: "#4b5563", marginBottom: 4 }}>
        例：「3ヶ月以内に“指名されるWebデザイナー”として案件受注できる状態にする」
      </label>
      <textarea
        rows={3}
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
        placeholder="あなたの言葉で、最初の目標を1文で書いてみてください。"
        style={{
          width: "100%",
          borderRadius: 12,
          border: "1px solid #d1d5db",
          padding: "8px 10px",
          fontSize: 13,
          resize: "vertical",
          marginTop: 4,
        }}
      />
    </>
  );
}

function StepComplete({ goal }: { goal: string }) {
  return (
    <>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            width: 90,
            height: 90,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 30% 20%, #e0f2fe, transparent 55%), radial-gradient(circle at 70% 80%, #bfdbfe, transparent 55%), linear-gradient(145deg, #2563eb, #38bdf8)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 16px 40px rgba(37,99,235,0.45)",
          }}
        >
          <span
            style={{
              fontSize: 40,
              color: "#fefce8",
            }}
          >
            ✓
          </span>
        </div>

        <h2
          style={{
            fontSize: 22,
            fontWeight: 800,
            margin: 0,
          }}
        >
          チュートリアル完了、お疲れさまです！
        </h2>
        <p
          style={{
            fontSize: 13,
            color: "#4b5563",
            margin: 0,
            maxWidth: 420,
          }}
        >
          これで、SEEK THE Designer の学び方のイメージがつかめました。ここからは実際の動画と課題に取り組んでいきましょう。
        </p>

        {goal && (
          <section
            style={{
              width: "100%",
              marginTop: 8,
              borderRadius: 16,
              border: "1px solid #bfdbfe",
              backgroundColor: "#eff6ff",
              padding: 12,
              boxShadow: "0 14px 32px rgba(148,163,184,0.35)",
            }}
          >
            <p
              style={{
                fontSize: 12,
                color: "#1d4ed8",
                margin: 0,
                marginBottom: 4,
                fontWeight: 600,
                textAlign: "left",
              }}
            >
              設定した目標
            </p>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <div
                style={{
                  flex: 1,
                  fontSize: 13,
                  color: "#111827",
                  textAlign: "left",
                }}
              >
                {goal}
              </div>
              <div
                style={{
                  width: 72,
                  height: 48,
                  borderRadius: 12,
                  background:
                    "linear-gradient(135deg,#e0f2fe,#f5f3ff)",
                }}
              />
            </div>
          </section>
        )}

        <p
          style={{
            fontSize: 12,
            color: "#6b7280",
            margin: 0,
          }}
        >
          目標はあとからマイページでいつでも見直し・更新できます。
        </p>

        <div
          style={{
            marginTop: 8,
            width: "100%",
            borderRadius: 999,
            padding: "8px 12px",
            backgroundColor: "#f3f4f6",
            fontSize: 12,
            color: "#374151",
          }}
        >
          最初のステップ：STEP① コンセプトメイキングから始めましょう
        </div>
      </div>
    </>
  );
}

