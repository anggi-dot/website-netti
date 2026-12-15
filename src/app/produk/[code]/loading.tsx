export default function ProductDetailLoading() {
  return (
    <div className="container" style={{ marginTop: 18 }} aria-busy="true" aria-label="Memuat detail produk">
      <div className="skeleton-block" style={{ height: 18, width: 220, marginBottom: 16 }} />
      <div className="two-col">
        <div className="skeleton-block" style={{ aspectRatio: "1 / 1", borderRadius: 16 }} />
        <div className="panel" style={{ display: "grid", gap: 12 }}>
          <div className="skeleton-block" style={{ height: 14, width: "30%" }} />
          <div className="skeleton-block" style={{ height: 28, width: "85%" }} />
          <div className="skeleton-block" style={{ height: 32, width: "45%" }} />
          <div className="skeleton-block" style={{ height: 72, width: "100%" }} />
          <div className="skeleton-block" style={{ height: 44, width: "100%", borderRadius: 999 }} />
        </div>
      </div>
    </div>
  );
}
