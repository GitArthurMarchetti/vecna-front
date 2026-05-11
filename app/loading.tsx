import { SkeletonHero, SkeletonRow } from "./components/skeletons";

export default function HomeLoading() {
  return (
    <div className="animate-pulse">
      <SkeletonHero />
      <section className="py-8 space-y-10 px-4 sm:px-6 md:px-10 lg:px-20 lg:py-12 lg:space-y-12">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonRow key={i} />
        ))}
      </section>
    </div>
  );
}
