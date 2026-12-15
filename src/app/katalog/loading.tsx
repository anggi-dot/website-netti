export default function KatalogLoading() {
  return (
    <div className="container" style={{ marginTop: 18 }} aria-busy="true" aria-label="Memuat katalog">
      <div className="skeleton-block" style={{ height: 30, width: 240, marginBottom: 8 }} />
      <div className="skeleton-block" style={{ height: 16, width: 320, marginBottom: 20 }} />
      <div className="product-grid">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            style={{
              background: "#ffffff",
              border: "1px solid var(--netti-border)",
              borderRadius: 16,
              padding: 8,
              display: "grid",
              gap: 8,
            }}
          >
            <div className="skeleton-block" style={{ aspectRatio: "1 / 1", borderRadius: 8 }} />
            <div className="skeleton-block" style={{ height: 12, width: "42%" }} />
            <div className="skeleton-block" style={{ height: 16, width: "88%" }} />
            <div className="skeleton-block" style={{ height: 18, width: "52%" }} />
            <div className="skeleton-block" style={{ height: 34, width: "100%", borderRadius: 8 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
