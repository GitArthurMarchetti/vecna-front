type MediaCardProps = {
  title: string;
  genres: string[];
  rating: number;
  year: number;
  accent: string;
};

export default function MediaCard({ title, genres, rating, year, accent }: MediaCardProps) {
  return (
    <div className="group relative flex-shrink-0 w-40 cursor-pointer">
      {/* Poster */}
      <div
        className="relative w-full h-60 rounded-xl overflow-hidden mb-2.5 transition-transform duration-300 group-hover:scale-105"
        style={{ background: `linear-gradient(160deg, ${accent} 0%, #000 100%)` }}
      >
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
        </div>

        {/* Rating */}
        <span className="absolute top-2.5 right-2.5 text-[11px] font-semibold text-violet-400">
          ★ {rating}
        </span>
      </div>

      {/* Meta */}
      <p className="text-sm font-medium text-white truncate leading-tight">{title}</p>
      <p className="text-xs text-zinc-600 mt-0.5">
        {genres[0]} · {year}
      </p>
    </div>
  );
}
