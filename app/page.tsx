import CatalogRow from "./components/CatalogRow";
import Hero from "./components/Hero";

const TRENDING = [
  { id: 1,  title: "Oppenheimer",              genres: ["Drama", "History"],   rating: 8.3, year: 2023, accent: "#451a03" },
  { id: 2,  title: "Poor Things",              genres: ["Comedy", "Fantasy"],  rating: 7.9, year: 2023, accent: "#052e16" },
  { id: 3,  title: "Past Lives",               genres: ["Romance", "Drama"],   rating: 7.8, year: 2023, accent: "#500724" },
  { id: 4,  title: "Killers of the Flower Moon", genres: ["Crime", "Drama"],   rating: 7.6, year: 2023, accent: "#431407" },
  { id: 5,  title: "The Zone of Interest",     genres: ["Drama", "War"],       rating: 7.4, year: 2023, accent: "#1e293b" },
  { id: 6,  title: "All of Us Strangers",      genres: ["Romance", "Fantasy"], rating: 7.7, year: 2023, accent: "#2e1065" },
  { id: 7,  title: "May December",             genres: ["Drama", "Mystery"],   rating: 7.0, year: 2023, accent: "#0c4a6e" },
  { id: 8,  title: "Saltburn",                 genres: ["Thriller", "Drama"],  rating: 7.1, year: 2023, accent: "#365314" },
];

const RECOMMENDED = [
  { id: 1,  title: "Annihilation",   genres: ["Sci-Fi", "Horror"],    rating: 7.5, year: 2018, accent: "#064e3b" },
  { id: 2,  title: "Ex Machina",     genres: ["Sci-Fi", "Thriller"],  rating: 7.7, year: 2015, accent: "#164e63" },
  { id: 3,  title: "Hereditary",     genres: ["Horror", "Drama"],     rating: 7.3, year: 2018, accent: "#450a0a" },
  { id: 4,  title: "Midsommar",      genres: ["Horror", "Mystery"],   rating: 7.1, year: 2019, accent: "#713f12" },
  { id: 5,  title: "Under the Skin", genres: ["Sci-Fi", "Drama"],     rating: 6.3, year: 2014, accent: "#1e1b4b" },
  { id: 6,  title: "Enemy",          genres: ["Thriller", "Mystery"], rating: 6.9, year: 2014, accent: "#3b2f04" },
  { id: 7,  title: "Mandy",          genres: ["Action", "Horror"],    rating: 6.5, year: 2018, accent: "#4c0519" },
  { id: 8,  title: "The Witch",      genres: ["Horror", "Drama"],     rating: 6.9, year: 2016, accent: "#1a2e05" },
];

const GAMES = [
  { id: 1,  title: "Elden Ring",       genres: ["RPG", "Action"],       rating: 9.4, year: 2022, accent: "#422006" },
  { id: 2,  title: "Baldur's Gate 3",  genres: ["RPG", "Strategy"],     rating: 9.6, year: 2023, accent: "#1e1b4b" },
  { id: 3,  title: "Alan Wake 2",      genres: ["Horror", "Adventure"], rating: 8.5, year: 2023, accent: "#450a0a" },
  { id: 4,  title: "Disco Elysium",    genres: ["RPG", "Mystery"],      rating: 9.1, year: 2019, accent: "#431407" },
  { id: 5,  title: "Hollow Knight",    genres: ["Action", "Adventure"], rating: 9.0, year: 2017, accent: "#1e1b4b" },
  { id: 6,  title: "Control",          genres: ["Action", "Sci-Fi"],    rating: 8.2, year: 2019, accent: "#134e4a" },
  { id: 7,  title: "Hades",            genres: ["Action", "RPG"],       rating: 9.2, year: 2020, accent: "#4a1942" },
  { id: 8,  title: "Returnal",         genres: ["Sci-Fi", "Action"],    rating: 8.3, year: 2021, accent: "#0c1445" },
];

export default function Home() {
  return (
    <div>
      <Hero />
      <section className="px-20 py-12 space-y-12">
        <CatalogRow title="Em Alta" items={TRENDING} />
        <CatalogRow title="Recomendados para Você" items={RECOMMENDED} />
        <CatalogRow title="Jogos em Destaque" items={GAMES} />
      </section>
    </div>
  );
}
