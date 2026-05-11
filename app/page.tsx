import FavoriteRow from "./components/FavoriteRow";
import PersonalizedRows, { type RowConfig } from "./components/PersonalizedRows";
import Hero from "./components/Hero";
import { getFeatured, getMediaPage } from "./lib/api";

const ROWS: RowConfig[] = [
  { title: "Trending",         personalizedTitle: "Recommended for You"  },
  { title: "Action",           personalizedTitle: "Action Picks",         terms: ["action", "shooter"]                  },
  { title: "Adventure",        personalizedTitle: "Adventure Picks",      terms: ["adventure"]                          },
  { title: "Science Fiction",  personalizedTitle: "Sci-Fi Picks",         terms: ["science fiction", "sci-fi"]          },
  { title: "Horror",           personalizedTitle: "Horror Picks",         terms: ["horror"]                             },
  { title: "Fantasy & RPG",    personalizedTitle: "Fantasy & RPG Picks",  terms: ["fantasy", "role-playing", "rpg"]     },
  { title: "Drama",            personalizedTitle: "Drama Picks",          terms: ["drama"]                              },
  { title: "Thriller & Crime", personalizedTitle: "Thriller Picks",       terms: ["thriller", "crime"]                  },
  { title: "Strategy",         personalizedTitle: "Strategy Picks",       terms: ["strategy"]                           },
  { title: "Comedy",           personalizedTitle: "Comedy Picks",         terms: ["comedy"]                             },
];

export default async function Home() {
  const [featured, rawMovies, rawGames] = await Promise.all([
    getFeatured(),
    getMediaPage("MOVIE", 0, 100),
    getMediaPage("GAME", 0, 50),
  ]);

  const all = [...rawMovies, ...rawGames].filter((m) => m.title);

  return (
    <div>
      <Hero movies={featured} />
      <section className="py-8 space-y-10 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12 lg:space-y-12">
        <FavoriteRow />
        <PersonalizedRows rows={ROWS} defaultItems={all} />
      </section>
    </div>
  );
}
