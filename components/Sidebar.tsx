"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export type SidebarActive = "dashboard" | "sections" | "portfolio" | "billing";

type Role = "student" | "teacher" | "admin" | null;

type Props = {
  active: SidebarActive;
};

export function Sidebar({ active }: Props) {
  const [role, setRole] = useState<Role>(null);

  useEffect(() => {
    const loadRole = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      setRole((profile?.role as Role) ?? null);
    };

    loadRole();
  }, []);
  const items: { key: SidebarActive; label: string; href: string }[] = [
    { key: "dashboard", label: "ダッシュボード", href: "/dashboard" },
    { key: "sections", label: "セクション一覧", href: "/sections" },
    { key: "portfolio", label: "マイポートフォリオ", href: "/portfolio" },
    { key: "billing", label: "プラン / お支払い", href: "/billing" },
  ];

  const subtitleMap: Record<SidebarActive, string> = {
    dashboard: "学習ダッシュボード",
    sections: "セクション一覧",
    portfolio: "マイポートフォリオ・成長記録",
    billing: "プラン / お支払い",
  };

  const subtitle = subtitleMap[active];

  return (
    <aside
      style={{
        width: 220,
        background:
          "linear-gradient(180deg, #ffffff 0%, #f3f4ff 40%, #eef2ff 100%)",
        borderRadius: 18,
        padding: "18px 16px",
        boxShadow: "0 16px 40px rgba(15,23,42,0.12)",
        display: "flex",
        flexDirection: "column",
        gap: 20,
        alignSelf: "flex-start",
        position: "sticky",
        top: 24,
        minHeight: "calc(100vh - 48px)",
        border: "1px solid #e5e7eb",
      }}
    >
      <div>
        <div
          style={{
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: 0.3,
          }}
        >
          Seek The Designer
        </div>
        <div
          style={{
            fontSize: 11,
            color: "#6b7280",
            marginTop: 4,
          }}
        >
          {subtitle}
        </div>
      </div>

      <nav>
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            display: "flex",
            flexDirection: "column",
            gap: 4,
            fontSize: 13,
          }}
        >
          {items.map((item) => {
            const isActive = item.key === active;

            if (isActive) {
              return (
                <li key={item.key}>
                  <div
                    style={{
                      padding: "8px 10px",
                      borderRadius: 999,
                      background:
                        "linear-gradient(90deg, #2563eb, #4f46e5)",
                      color: "white",
                      fontWeight: 600,
                    }}
                  >
                    {item.label}
                  </div>
                </li>
              );
            }

            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  style={{
                    display: "block",
                    padding: "8px 10px",
                    borderRadius: 999,
                    color: "#4b5563",
                    textDecoration: "none",
                  }}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {role === "admin" && (
          <>
            <div
              style={{
                marginTop: 16,
                marginBottom: 6,
                fontSize: 11,
                color: "#6b7280",
              }}
            >
              管理メニュー
            </div>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: 4,
                fontSize: 12,
              }}
            >
              <li>
                <Link
                  href="/admin/sections"
                  style={{
                    display: "block",
                    padding: "6px 10px",
                    borderRadius: 999,
                    color: "#4b5563",
                    textDecoration: "none",
                  }}
                >
                  セクション管理
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/videos"
                  style={{
                    display: "block",
                    padding: "6px 10px",
                    borderRadius: 999,
                    color: "#4b5563",
                    textDecoration: "none",
                  }}
                >
                  動画管理
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/users"
                  style={{
                    display: "block",
                    padding: "6px 10px",
                    borderRadius: 999,
                    color: "#4b5563",
                    textDecoration: "none",
                  }}
                >
                  ユーザー管理
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/subscriptions"
                  style={{
                    display: "block",
                    padding: "6px 10px",
                    borderRadius: 999,
                    color: "#4b5563",
                    textDecoration: "none",
                  }}
                >
                  サブスク一覧
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/comments"
                  style={{
                    display: "block",
                    padding: "6px 10px",
                    borderRadius: 999,
                    color: "#4b5563",
                    textDecoration: "none",
                  }}
                >
                  コメント承認
                </Link>
              </li>
            </ul>
          </>
        )}
      </nav>
    </aside>
  );
}
