import { Link } from "react-router-dom";

const highlights = [
  {
    title: "Delivery management",
    description:
      "Create deliveries, assign operational ownership, and follow each delivery through its validated lifecycle.",
  },
  {
    title: "Fleet management",
    description:
      "Keep customer, driver, vehicle, and user information organized in one secure workspace.",
  },
  {
    title: "Route intelligence",
    description:
      "Prepare the operational foundation for route-aware logistics without overstating features that are not live yet.",
  },
];

export default function PublicHomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link to="/" className="text-2xl font-bold tracking-tight">
            RouteSense
          </Link>
          <Link
            to="/login"
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold transition hover:bg-blue-400"
          >
            Sign in
          </Link>
        </div>
      </header>
      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-blue-300">
            Smart delivery operations
          </p>
          <h1 className="mt-6 text-5xl font-bold tracking-tight sm:text-6xl">
            Move every delivery forward with confidence.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
            RouteSense helps logistics teams manage deliveries, customers,
            drivers, vehicles, and day-to-day operations from one platform.
          </p>
          <Link
            to="/login"
            className="mt-8 inline-flex rounded-lg bg-blue-500 px-6 py-3 font-semibold transition hover:bg-blue-400"
          >
            Open operations workspace
          </Link>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl">
          <p className="text-sm font-semibold text-blue-300">
            Built for clarity
          </p>
          <p className="mt-4 text-2xl font-semibold">
            One reliable view of your logistics operation.
          </p>
          <div className="mt-8 space-y-4 text-sm text-slate-300">
            <p>Validated delivery status transitions</p>
            <p>Permission-aware operational access</p>
            <p>Auditable identity and delivery activity</p>
          </div>
        </div>
      </section>
      <section className="bg-white py-20 text-slate-900">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-3xl font-bold">The RouteSense foundation</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {highlights.map((highlight) => (
              <article
                key={highlight.title}
                className="rounded-2xl bg-slate-50 p-6"
              >
                <h3 className="text-xl font-semibold">{highlight.title}</h3>
                <p className="mt-3 leading-7 text-slate-600">
                  {highlight.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <footer className="border-t border-white/10 px-6 py-8 text-center text-sm text-slate-400">
        RouteSense · Smart delivery and fleet management
      </footer>
    </main>
  );
}
