"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function AdminPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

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
      if (role !== "admin") {
        router.replace("/login");
        return;
      }

      // admin の場合はメインのダッシュボードへ案内
      router.replace("/dashboard");
    };
    load();
  }, [router]);

  return (
    <main style={{ maxWidth: 600, margin: "40px auto", padding: 16 }}>
      <p>管理ダッシュボードにリダイレクトしています...</p>
    </main>
  );
}
