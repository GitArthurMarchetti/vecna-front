export default function ShowsPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center">
      <div className="w-16 h-16 rounded-full border border-white/10 flex items-center justify-center mb-6">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-zinc-600"
        >
          <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
          <polyline points="17 2 12 7 7 2" />
        </svg>
      </div>
      <h1 className="text-2xl font-bold text-white mb-3">TV Shows — Coming Soon</h1>
      <p className="text-zinc-500 max-w-sm text-sm leading-relaxed">
        TV show ingestion is not yet available. The catalog will be populated once
        the backend TMDB series pipeline is live.
      </p>
    </div>
  );
}
