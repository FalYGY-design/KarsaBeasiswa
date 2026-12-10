"use client";

export function RefreshPageButton() {
  return (
    <button
      className="button button-primary"
      onClick={() => window.location.reload()}
      type="button"
    >
      Muat ulang halaman
    </button>
  );
}
