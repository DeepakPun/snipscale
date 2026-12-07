import Link from "next/link";

export default function NotFound() {
    return (
        <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 sm:p-8 md:p-12 flex items-center justify-center">
            <div className="max-w-md w-full rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center space-y-6">
                <div className="inline-flex items-center justify-center rounded-full bg-emerald-950/60 border border-emerald-800/60 px-3.5 py-1 text-xs font-mono font-semibold text-emerald-400">
                    404 • NOT FOUND
                </div>

                <div className="space-y-2">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                        Short link not found
                    </h1>
                    <p className="text-slate-400 text-sm">
                        The link you followed may have been deleted, expired, or never existed.
                    </p>
                </div>

                <div className="pt-2">
                    <Link
                        href="/"
                        className="inline-flex items-center justify-center rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition"
                    >
                        ← Back to SnipScale
                    </Link>
                </div>
            </div>
        </main>
    );
}
