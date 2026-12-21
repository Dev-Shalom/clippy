export default function Loading() {
  return (
    <div className="cp-status-page" role="status" aria-label="Loading page">
      <div className="cp-skeleton-frame">
        <div className="cp-skeleton-line cp-skeleton-short" />
        <div className="cp-skeleton-line cp-skeleton-title" />
        <div className="cp-skeleton-line cp-skeleton-body" />
      </div>
    </div>
  );
}
