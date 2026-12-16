"use client";

import { useState, useMemo } from "react";
import { Search, FileText, Download, Clock } from "lucide-react";
import { useFetchSops } from "@/hooks/sops/actions";
import { Sops } from "@/services/sops";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/public/Navbar";

export default function SOpsPortal() {
  const { data: sopsData, isLoading } = useFetchSops();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredSops = useMemo(() => {
    if (!sopsData) return [];
    if (!searchTerm) return sopsData;

    return sopsData.filter(
      (sop) =>
        sop.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sop.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [sopsData, searchTerm]);

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <Navbar />
      <div className="flex-1 pb-20">
        {/* Hero Banner Section */}
        <div className="bg-brand-700 text-white pt-24 pb-16 px-6 md:px-12 relative overflow-hidden">
          {/* Abstract Background Design */}
          <div className="absolute top-0 right-0 w-full h-full opacity-10 pointer-events-none">
            <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[150%] bg-amber-500 rounded blur-[100px]" />
            <div className="absolute bottom-[-20%] left-[-10%] w-[40%] h-[100%] bg-brand-400 rounded blur-[120px]" />
          </div>

          <div className="max-w-6xl mx-auto relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center rounded px-3 py-1 text-sm font-medium bg-white/10 text-brand-100 border border-white/20 mb-6 backdrop-blur-sm">
                Tamarind Group Official Docs
              </div>
              <h1 className="text-xl md:text-xl font-bold tracking-tight mb-4">
                Standard Operating Procedures
              </h1>
              <p className="text-lg text-brand-100 font-medium">
                Access the official documentation to ensure consistent excellence across all Tamarind operations.
              </p>
            </div>

            <div className="w-full md:w-80 space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400" />
                <Input
                  type="text"
                  placeholder="Search SOPs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 h-12 bg-white text-stone-900 border-none rounded shadow-lg placeholder:text-stone-500 focus-visible:ring-2 focus-visible:ring-amber-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-6xl mx-auto px-6 md:px-12 -mt-8 relative z-20">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-white rounded p-6 shadow-sm">
                  <Skeleton className="h-10 w-10 rounded mb-4" />
                  <Skeleton className="h-6 w-3/4 mb-3" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-5/6" />
                  <div className="mt-8 pt-4 border-t border-stone-100">
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredSops.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSops.map((sop: Sops) => (
                <div
                  key={sop.id}
                  className="bg-white rounded p-6 shadow-md shadow-stone-200/50 border border-stone-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
                >
                  <div className="flex-grow">
                    <div className="w-12 h-12 bg-amber-50 rounded flex items-center justify-center text-amber-600 mb-5 relative group-hover:scale-110 transition-transform">
                      <FileText className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-semibold text-stone-900 mb-3 line-clamp-2">
                      {sop.title}
                    </h3>
                    <p className="text-stone-600 text-sm leading-relaxed mb-6 line-clamp-3">
                      {sop.description}
                    </p>
                  </div>

                  <div className="mt-auto">
                    <div className="flex items-center text-xs text-stone-400 font-medium mb-4 gap-1.5">
                      <Clock className="w-4 h-4" />
                      Updated {new Date(sop.updated_at || sop.created_at).toLocaleDateString()}
                    </div>
                    {(sop.file || sop.assets?.some((a) => a.is_active)) && (
                      <a
                        href={
                          sop.file ||
                          sop.assets?.find((a) => a.is_active)?.file ||
                          "#"
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="flex w-full items-center justify-center gap-2 bg-stone-50 hover:bg-brand-700 text-stone-700 hover:text-white border border-stone-200 hover:border-brand-700 rounded py-3 font-semibold transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        {sop.file ? "Download PDF" : "Open Media"}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded p-16 text-center shadow-sm border border-stone-100 mt-8">
              <div className="w-20 h-20 bg-stone-50 rounded flex items-center justify-center text-stone-400 mx-auto mb-6">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-semibold text-stone-900 mb-2">No results found</h3>
              <p className="text-stone-500 max-w-md mx-auto">
                We couldn't find any Standard Operating Procedures matching your search criteria. Try using different keywords.
              </p>
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="mt-6 text-brand-700 font-semibold hover:underline"
                >
                  Clear Search
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}