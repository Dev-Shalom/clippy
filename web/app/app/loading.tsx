export default function AppLoading() {
  return (
    <main className="cp-wrap cp-studio-main" role="status" aria-label="Loading your studio">
      <div className="cp-studio-skeleton" aria-busy="true">
        <p className="cp-studio-skeleton-note">Loading your studio…</p>
        <div className="cp-skeleton-line cp-skeleton-short" />
        <div className="cp-skeleton-line cp-skeleton-title" />
        <div className="cp-studio-skeleton-cards"><i /><i /><i /></div>
        <div className="cp-studio-skeleton-panels"><i /><i /></div>
      </div>
    </main>
  );
}
