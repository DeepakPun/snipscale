"use client";

import { useState, useEffect } from "react";
import type { FormEvent } from "react";

interface ShortUrl {
  _id: string;
  shortCode: string;
  originalUrl: string;
  clicks: number;
  createdAt: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
const EXAMPLE_URL = "https://notes.deepakpun.com/notes/en/microservices-architecture/";
const MAX_SANDBOX_URLS = 25;

export default function Home() {
  const [originalUrl, setOriginalUrl] = useState("");
  const [urls, setUrls] = useState<ShortUrl[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const extractUrls = (payload: unknown): ShortUrl[] => {
    if (Array.isArray(payload)) return payload;
    if (payload && typeof payload === "object" && "data" in payload) {
      const data = (payload as { data?: unknown }).data;
      return Array.isArray(data) ? data : [];
    }
    return [];
  };

  const fetchUrls = async () => {
    try {
      const res = await fetch(`${API_URL}/api/urls`);
      if (!res.ok) throw new Error("Failed to fetch URLs");
      const payload = await res.json();
      setUrls(extractUrls(payload));
    } catch (err) {
      console.error(err);
      setError("Could not connect to Redirect Service.");
    }
  };

  useEffect(() => {
    let ignore = false;

    async function loadInitialUrls() {
      try {
        const res = await fetch(`${API_URL}/api/urls`);
        if (!res.ok) throw new Error("Failed to fetch URLs");
        const payload = await res.json();
        if (!ignore) {
          setUrls(extractUrls(payload));
        }
      } catch (err) {
        if (!ignore) {
          console.error(err);
          setError("Could not connect to Redirect Service.");
        }
      }
    }

    loadInitialUrls();

    return () => {
      ignore = true;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!originalUrl.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}/api/urls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalUrl }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to shorten URL");
      }

      setOriginalUrl("");
      await fetchUrls();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error creating short URL. Check backend logs.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (shortCode: string) => {
    try {
      const res = await fetch(`${API_URL}/api/urls/${shortCode}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete URL");
      await fetchUrls();
    } catch (err) {
      console.error(err);
      setError("Error deleting URL.");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 sm:p-8 md:p-12">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <header className="border-b border-slate-800 pb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              SnipScale
            </h1>
            <span className="rounded-full bg-amber-950/60 border border-amber-800/60 px-3 py-1 text-xs font-medium text-amber-300">
              DevOps Sandbox • Public Lab
            </span>
          </div>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            A decoupled, microservice-based URL shortener. Paste any long link below to generate a short redirect slug and track live click counts.
          </p>

          <p className="text-slate-400 text-xs sm:text-sm break-all">
            Connected to <code className="text-emerald-400">{API_URL}</code> • Made with ❤ and ☕
          </p>
        </header>

        {/* Form & Sandbox Notice */}
        <section className="space-y-3">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="url"
              required
              placeholder={EXAMPLE_URL}
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-4 py-3.5 sm:py-3 text-base sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-6 py-3.5 sm:py-3 text-base sm:text-sm font-semibold text-white transition cursor-pointer"
            >
              {loading ? "Shortening..." : "Shorten URL"}
            </button>
          </form>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => setOriginalUrl(EXAMPLE_URL)}
              className="text-left text-emerald-400 hover:text-emerald-300 underline cursor-pointer w-fit"
            >
              Try example URL (Microservices Architecture Note)
            </button>
            <span>
              Lab notice: To keep the sandbox tidy, only the latest{" "}
              <strong className="text-slate-300">{MAX_SANDBOX_URLS}</strong> links are kept.
            </span>
          </div>
        </section>

        {error && (
          <div className="rounded-lg bg-red-950/60 border border-red-800 p-4 text-base sm:text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Links Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-lg font-semibold text-slate-200">
              Active Links ({urls.length})
            </h2>
            <button
              onClick={fetchUrls}
              className="text-sm sm:text-xs text-slate-400 hover:text-white underline cursor-pointer py-1"
            >
              Refresh Clicks
            </button>
          </div>

          {urls.length === 0 ? (
            <p className="text-slate-500 text-base sm:text-sm py-8 text-center border border-dashed border-slate-800 rounded-lg px-4">
              No shortened links yet. Paste a URL above (or click &ldquo;Try example URL&rdquo;) to get started.
            </p>
          ) : (
            <>
              {/* Mobile Card View (< 768px) */}
              <div className="space-y-3 md:hidden">
                {urls.map((item) => (
                  <div
                    key={item._id}
                    className="rounded-lg border border-slate-800 bg-slate-900/50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={`${API_URL}/${item.shortCode}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-lg font-semibold text-emerald-400 hover:underline"
                      >
                        /{item.shortCode}
                      </a>
                      <span className="rounded-full bg-slate-800 px-3 py-1 text-sm font-medium text-slate-200">
                        {item.clicks} {item.clicks === 1 ? "click" : "clicks"}
                      </span>
                    </div>

                    <p className="text-base text-slate-300 break-all">
                      {item.originalUrl}
                    </p>

                    <div className="flex justify-end pt-1 border-t border-slate-800/80">
                      <button
                        onClick={() => handleDelete(item.shortCode)}
                        className="text-sm font-medium text-red-400 hover:text-red-300 cursor-pointer py-1 px-2"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View (>= 768px) */}
              <div className="hidden md:block rounded-lg border border-slate-800 overflow-hidden">
                <table className="w-full table-fixed text-left text-sm">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                    <tr>
                      <th className="w-32 px-4 py-3">Short Link</th>
                      <th className="px-4 py-3">Destination</th>
                      <th className="w-24 px-4 py-3 text-center">Clicks</th>
                      <th className="w-24 px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-900/40">
                    {urls.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-900/80">
                        <td className="px-4 py-3 font-mono text-emerald-400">
                          <a
                            href={`${API_URL}/${item.shortCode}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline"
                          >
                            /{item.shortCode}
                          </a>
                        </td>
                        <td className="px-4 py-3 text-slate-300 truncate" title={item.originalUrl}>
                          {item.originalUrl}
                        </td>
                        <td className="px-4 py-3 text-center font-medium text-slate-200">
                          {item.clicks}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDelete(item.shortCode)}
                            className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}