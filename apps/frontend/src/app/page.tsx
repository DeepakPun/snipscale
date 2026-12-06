"use client";

import { useState, useEffect, FormEvent } from "react";

interface ShortUrl {
  _id: string;
  shortCode: string;
  originalUrl: string;
  clicks: number;
  createdAt: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function Home() {
  const [originalUrl, setOriginalUrl] = useState("");
  const [urls, setUrls] = useState<ShortUrl[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchUrls = async () => {
    try {
      const res = await fetch(`${API_URL}/api/urls`);
      if (!res.ok) throw new Error("Failed to fetch URLs");
      const data = await res.json();
      setUrls(data);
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
        const data = await res.json();
        if (!ignore) {
          setUrls(data);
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

      if (!res.ok) throw new Error("Failed to shorten URL");

      setOriginalUrl("");
      await fetchUrls();
    } catch (err) {
      console.error(err);
      setError("Error creating short URL. Check backend logs.");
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
        <header className="border-b border-slate-800 pb-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            SnipScale
          </h1>
          <p className="text-slate-400 text-base sm:text-sm mt-2 break-all">
            Cloud-Native URL Shortener • Connected to{" "}
            <code className="text-emerald-400">{API_URL}</code>
          </p>
          <p className="text-slate-400 text-sm mt-1">
            Made with ❤️ and ☕
          </p>
        </header>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            required
            placeholder="https://example.com"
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
              No shortened links yet. Paste a URL above to get started.
            </p>
          ) : (
            <>
              {/* Mobile Card View (< 768px): Zero horizontal scroll, larger fonts */}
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

              {/* Desktop Table View (>= 768px): Fixed column widths so truncation works */}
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
                        <td className="px-4 py-3 text-center font-semibold">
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
