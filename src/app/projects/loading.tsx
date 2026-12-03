export default function ProjectsLoading() {
  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8" aria-busy="true" aria-live="polite">
      <div className="mx-auto max-w-6xl">
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-slate-600">
          Loading projects…
        </p>
      </div>
    </main>
  );
}
