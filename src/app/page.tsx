import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const foundationAreas = [
  { label: "Projects", detail: "Organize delivery work in one focused workspace." },
  { label: "Specifications", detail: "Turn agreed requirements into clear, testable work." },
  { label: "Activity", detail: "Keep scope and delivery decisions auditable." },
];

export default function Home() {
  return (
    <main className="flex min-h-screen flex-1 flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5 lg:px-8">
          <Link className="text-lg font-bold tracking-tight text-slate-950" href="/">
            SpecFlow AI
          </Link>
          <Button variant="secondary" type="button" disabled>
            Sign in coming soon
          </Button>
        </div>
      </header>
      <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-16 lg:px-8">
        <div className="max-w-3xl">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">
            Project foundation
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
            From agreed requirements to confident delivery.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            A calm, auditable workspace for software consultancies. The foundation is ready for
            authenticated project work in the next phase.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button type="button" disabled>
              Open workspace
            </Button>
            <Button variant="secondary" type="button" disabled>
              View documentation
            </Button>
          </div>
        </div>
        <div className="mt-20 grid gap-4 md:grid-cols-3" aria-label="Workspace areas">
          {foundationAreas.map((area) => (
            <Card key={area.label} className="p-6">
              <h2 className="text-base font-semibold text-slate-950">{area.label}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{area.detail}</p>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
