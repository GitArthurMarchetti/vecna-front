import FavoriteRow from "@/app/components/FavoriteRow";
import PersonalizedRows, { type RowConfig } from "@/app/components/PersonalizedRows";
import { getMediaPage } from "@/app/lib/api";

const ROWS: RowConfig[] = [
  { title: "All Games",       personalizedTitle: "Recommended Games"  },
  { title: "Action",          personalizedTitle: "Action Picks",       terms: ["action", "shooter"]       },
  { title: "Adventure",       personalizedTitle: "Adventure Picks",    terms: ["adventure"]               },
  { title: "RPG",             personalizedTitle: "RPG Picks",          terms: ["role-playing", "rpg"]     },
  { title: "Strategy",        personalizedTitle: "Strategy Picks",     terms: ["strategy"]                },
  { title: "Horror",          personalizedTitle: "Horror Picks",       terms: ["horror"]                  },
  { title: "Fighting",        personalizedTitle: "Fighting Picks",     terms: ["fighting"]                },
  { title: "Sports & Racing", personalizedTitle: "Sports Picks",       terms: ["sport", "racing"]         },
  { title: "Puzzle",          personalizedTitle: "Puzzle Picks",       terms: ["puzzle"]                  },
  { title: "Platform",        personalizedTitle: "Platform Picks",     terms: ["platform"]                },
];

export default async function GamesPage() {
  const raw   = await getMediaPage("GAME", 0, 50);
  const games = raw.filter((m) => m.title);

  return (
    <div>
      <section className="py-8 space-y-10 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12 lg:space-y-12">
        <FavoriteRow />
        <PersonalizedRows rows={ROWS} defaultItems={games} filterType="GAME" />
      </section>
    </div>
  );
}
