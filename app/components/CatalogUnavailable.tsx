export default function CatalogUnavailable() {
  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-semibold text-white">The movie catalog is waking up</h1>
      <p className="mt-3 max-w-md text-sm text-zinc-400">
        The recommendation API isn&apos;t responding right now. Please refresh the page in a minute.
      </p>
    </div>
  );
}
