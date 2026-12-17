import CatalogUnavailable from "@/app/components/CatalogUnavailable";
import FavoriteRow from "@/app/components/FavoriteRow";
import PersonalizedRows, { type RowConfig } from "@/app/components/PersonalizedRows";
import { getMediaPage } from "@/app/lib/api";

const ROWS: RowConfig[] = [
  { title: "All Movies",       personalizedTitle: "Recommended Movies"   },
  { title: "Action",           personalizedTitle: "Action Picks",         terms: ["action"]             },
  { title: "Adventure",        personalizedTitle: "Adventure Picks",      terms: ["adventure"]          },
  { title: "Science Fiction",  personalizedTitle: "Sci-Fi Picks",         terms: ["science fiction"]    },
  { title: "Horror",           personalizedTitle: "Horror Picks",         terms: ["horror"]             },
  { title: "Fantasy",          personalizedTitle: "Fantasy Picks",        terms: ["fantasy"]            },
  { title: "Drama",            personalizedTitle: "Drama Picks",          terms: ["drama"]              },
  { title: "Thriller & Crime", personalizedTitle: "Thriller Picks",       terms: ["thriller", "crime"]  },
  { title: "Comedy",           personalizedTitle: "Comedy Picks",         terms: ["comedy"]             },
  { title: "Animation",        personalizedTitle: "Animation Picks",      terms: ["animation"]          },
  { title: "Documentary",      personalizedTitle: "Documentary Picks",    terms: ["documentary"]        },
];

export default async function MoviesPage() {
  const raw    = await getMediaPage("MOVIE", 0, 100);
  const movies = raw.filter((m) => m.title);

  return (
    <div>
      <section className="py-8 space-y-10 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12 lg:space-y-12">
        {movies.length === 0 && <CatalogUnavailable />}
        <FavoriteRow />
        <PersonalizedRows rows={ROWS} defaultItems={movies} filterType="MOVIE" />
      </section>
    </div>
  );
}
