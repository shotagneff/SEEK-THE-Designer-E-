export default function VideosIndexPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        backgroundColor: "#f3f4f6",
        padding: "24px 16px",
      }}
    >
      <div
        style={{
          maxWidth: 960,
          margin: "0 auto",
          backgroundColor: "white",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 10px 30px rgba(15,23,42,0.08)",
        }}
      >
        <h1
          style={{
            fontSize: 20,
            fontWeight: 700,
            marginBottom: 8,
          }}
        >
          動画一覧（ダミーページ）
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "#4b5563",
            marginBottom: 8,
          }}
        >
          /videos 用のインデックスページです。まだ動画一覧の実装は行っていません。
        </p>
        <p
          style={{
            fontSize: 13,
            color: "#6b7280",
          }}
        >
          個別の動画ページにアクセスする場合は、URL パラメータ付きで /videos/[id] にアクセスしてください。
        </p>
      </div>
    </main>
  );
}
