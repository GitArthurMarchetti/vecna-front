import CatalogUnavailable from "./components/CatalogUnavailable";
import FavoriteRow from "./components/FavoriteRow";
import PersonalizedRows, { type RowConfig } from "./components/PersonalizedRows";
import Hero from "./components/Hero";
import { getFeatured } from "./lib/api";
import { getDefaultItems } from "./lib/default-rows";

const ROWS: RowConfig[] = [
  { title: "Top Rated",        personalizedTitle: "Recommended for You"                                    },
  { title: "Action",           personalizedTitle: "Action Picks",        terms: ["action"]                   },
  { title: "Adventure",        personalizedTitle: "Adventure Picks",     terms: ["adventure"]                },
  { title: "Science Fiction",  personalizedTitle: "Sci-Fi Picks",        terms: ["science fiction"]          },
  { title: "Horror",           personalizedTitle: "Horror Picks",        terms: ["horror"]                   },
  { title: "Fantasy",          personalizedTitle: "Fantasy Picks",       terms: ["fantasy"]                  },
  { title: "Drama",            personalizedTitle: "Drama Picks",         terms: ["drama"]                    },
  { title: "Thriller & Crime", personalizedTitle: "Thriller Picks",      terms: ["thriller", "crime"]        },
  { title: "Comedy",           personalizedTitle: "Comedy Picks",        terms: ["comedy"]                   },
];

export default async function Home() {
  const [featured, movies] = await Promise.all([
    getFeatured(),
    getDefaultItems(ROWS.flatMap((row) => row.terms ?? [])),
  ]);

  return (
    <div>
      <Hero movies={featured} />
      <section className="py-8 space-y-10 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12 lg:space-y-12">
        {featured.length === 0 && movies.length === 0 && <CatalogUnavailable />}
        <FavoriteRow />
        <PersonalizedRows rows={ROWS} defaultItems={movies} />
      </section>
    </div>
  );
}
