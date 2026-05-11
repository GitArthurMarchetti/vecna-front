import MediaCard from "./MediaCard";

type MediaItem = {
  id: number;
  title: string;
  genres: string[];
  rating: number;
  year: number;
  accent: string;
};

type CatalogRowProps = {
  title: string;
  items: MediaItem[];
};

export default function CatalogRow({ title, items }: CatalogRowProps) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-white mb-4 tracking-wide">{title}</h2>
      <div className="flex gap-4 overflow-x-auto pb-3 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {items.map((item) => (
          <MediaCard key={item.id} {...item} />
        ))}
      </div>
    </div>
  );
}
