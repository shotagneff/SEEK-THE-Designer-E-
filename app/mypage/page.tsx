"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MyPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/portfolio");
  }, [router]);

  return (
    <main
      style={{ maxWidth: 480, margin: "40px auto", padding: 16, fontSize: 14 }}
    >
      <p style={{ margin: 0 }}>マイページは「マイポートフォリオ・成長記録」に統合されました。</p>
      <p style={{ marginTop: 8 }}>自動的にマイポートフォリオへ移動します...</p>
    </main>
  );
}
