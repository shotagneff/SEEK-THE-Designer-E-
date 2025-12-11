"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function TeacherPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profiles } = await supabase
        .from("profiles")
        .select("role, email")
        .eq("id", user.id)
        .maybeSingle();

      const role = profiles?.role;
      const emailValue = profiles?.email ?? user.email ?? null;

      if (role !== "teacher" && role !== "admin") {
        router.replace("/login");
        return;
      }

      setEmail(emailValue);
    };
    load();
  }, [router]);

  return (
    <main style={{ maxWidth: 600, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>
        講師用ダッシュボード
      </h1>
      <p>
        あなたは <strong>teacher</strong> または <strong>admin</strong> ロールのユーザーとしてログインしています。
      </p>
      {email && <p style={{ marginTop: 8 }}>メールアドレス: {email}</p>}
    </main>
  );
}
