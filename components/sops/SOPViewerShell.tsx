"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useSession } from "next-auth/react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  CheckCircle,
  FileText,
  Video,
  Headphones,
  Award,
} from "lucide-react";

import { getAuthSop, Sops } from "@/services/sops";
import { SOPAsset } from "@/services/sopassets";
import { updateSOPProgressBySOP } from "@/services/sopprogress";
import { Badge } from "@/components/ui/badge";
import MediaPlayer from "@/components/sops/MediaPlayer";

const PDFViewer = dynamic(() => import("@/components/sops/PDFViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 bg-stone-50 rounded-lg flex items-center justify-center text-stone-400 border border-stone-200">
      <Loader2 className="h-6 w-6 animate-spin mr-2" /> Initializing PDF Viewer...
    </div>
  ),
});

interface CustomSession {
  user?: {
    token?: string;
  };
}

// Video first, then audio, PDF last. Within a type, oldest upload first.
const ASSET_ORDER: Record<string, number> = { video: 0, audio: 1, pdf: 2 };
function sortAssets(assets: SOPAsset[]) {
  return assets
    .filter((a) => a.is_active)
    .sort(
      (a, b) =>
        (ASSET_ORDER[a.asset_type] ?? 9) - (ASSET_ORDER[b.asset_type] ?? 9) ||
        (a.created_at || "").localeCompare(b.created_at || "")
    );
}

function getAssetIcon(type: string) {
  if (type === "video") return <Video className="w-3.5 h-3.5" />;
  if (type === "audio") return <Headphones className="w-3.5 h-3.5" />;
  return <FileText className="w-3.5 h-3.5" />;
}

export default function SOPViewerShell({
  badgesPath = "/employee/badges",
}: {
  badgesPath?: string;
}) {
  const { sop_reference } = useParams();
  const { data: session } = useSession() as { data: CustomSession | null };
  const router = useRouter();
  const queryClient = useQueryClient();

  const [sop, setSop] = useState<Sops | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedAssetRef, setSelectedAssetRef] = useState<string>("legacy_pdf");
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [highestPageRead, setHighestPageRead] = useState<number>(0);
  const [overallPercent, setOverallPercent] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [badgeRef, setBadgeRef] = useState<string | null>(null);
  const [isUpdatingProgress, setIsUpdatingProgress] = useState(false);
  const [windowWidth, setWindowWidth] = useState<number>(800);

  useEffect(() => {
    const handleResize = () =>
      setWindowWidth(Math.min(window.innerWidth - 64, 800));
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const token = session?.user?.token;
  // The session object is replaced whenever NextAuth refetches it (window
  // focus, progress updates), so key the load on the token string and pick
  // the starting format only once. Otherwise the viewer reloads and jumps
  // back to the first format while someone is watching.
  const initialisedFor = useRef<string | null>(null);

  useEffect(() => {
    const fetchSop = async () => {
      if (!token || !sop_reference) return;
      if (initialisedFor.current === sop_reference) return;
      initialisedFor.current = sop_reference as string;
      try {
        const data = await getAuthSop(sop_reference as string, {
          headers: { Authorization: `Token ${token}` },
        });
        setSop(data);

        const initialPercent =
          data.progress?.completion_percent ??
          data.progress?.max_scroll_percent ??
          0;
        setOverallPercent(initialPercent);
        setIsCompleted(data.progress?.status === "Completed");
        setBadgeRef(data.progress?.badge_reference || null);

        const initialAsset = sortAssets(data.assets || [])[0] || null;

        if (initialAsset) {
          setSelectedAssetRef(initialAsset.reference);
          if (initialAsset.asset_type === "pdf") {
            const savedPage =
              data.progress?.asset_progress?.[initialAsset.reference]
                ?.highest_page_read ??
              data.progress?.highest_page_read ??
              0;
            setHighestPageRead(savedPage);
            const total = initialAsset.total_pages || data.total_pages;
            setPageNumber(
              savedPage > 0 && savedPage < total ? savedPage + 1 : 1
            );
          }
        } else {
          setSelectedAssetRef("legacy_pdf");
          const savedPage = data.progress?.highest_page_read || 0;
          setHighestPageRead(savedPage);
          setPageNumber(
            savedPage > 0 && savedPage < data.total_pages ? savedPage + 1 : 1
          );
        }
      } catch (err) {
        console.error(err);
        initialisedFor.current = null;
        setError("Failed to load SOP details.");
      } finally {
        setLoading(false);
      }
    };
    fetchSop();
  }, [token, sop_reference]);

  const activeAssets = useMemo<SOPAsset[]>(() => {
    if (!sop) return [];
    return sortAssets(sop.assets || []);
  }, [sop]);

  const activeAsset = useMemo<SOPAsset | null>(() => {
    return activeAssets.find((a) => a.reference === selectedAssetRef) || null;
  }, [activeAssets, selectedAssetRef]);

  const handleSelectAsset = (asset: SOPAsset) => {
    setSelectedAssetRef(asset.reference);
    if (asset.asset_type === "pdf") {
      const savedPage =
        sop?.progress?.asset_progress?.[asset.reference]?.highest_page_read ??
        0;
      setHighestPageRead(savedPage);
      setPageNumber(
        savedPage > 0 && savedPage < asset.total_pages ? savedPage + 1 : 1
      );
      setNumPages(0);
    }
  };

  const invalidateRelated = () => {
    queryClient.invalidateQueries({ queryKey: ["account"] });
    queryClient.invalidateQueries({ queryKey: ["auth-sops"] });
    queryClient.invalidateQueries({ queryKey: ["sops"] });
    queryClient.invalidateQueries({ queryKey: ["employees"] });
    queryClient.invalidateQueries({ queryKey: ["sopbadges"] });
  };

  const syncProgress = async (payload: {
    asset_reference?: string;
    highest_page_read?: number;
    highest_second_watched?: number;
    completed?: boolean;
  }) => {
    if (!token || !sop) return;
    setIsUpdatingProgress(true);
    try {
      const res = await updateSOPProgressBySOP(sop.reference, payload, {
        headers: { Authorization: `Token ${token}` },
      });
      setOverallPercent(res.completion_percent ?? res.max_scroll_percent ?? overallPercent);
      if (res.status === "Completed") {
        setIsCompleted(true);
      }
      if (res.badge_reference) {
        setBadgeRef(res.badge_reference);
      }
      setSop((prev) =>
        prev
          ? {
              ...prev,
              progress: {
                ...prev.progress,
                status: res.status,
                highest_page_read: res.highest_page_read,
                highest_second_watched: res.highest_second_watched,
                last_asset_reference: res.last_asset_reference,
                last_asset_type: res.last_asset_type,
                asset_progress: res.asset_progress,
                completion_percent: res.completion_percent,
                max_scroll_percent: res.max_scroll_percent,
                badge_reference: res.badge_reference,
                badge_code: res.badge_code,
              },
            }
          : prev
      );
      invalidateRelated();
    } catch (err) {
      console.error("Failed to sync progress:", err);
    } finally {
      setIsUpdatingProgress(false);
    }
  };

  const handlePdfLoaded = ({ numPages: total }: { numPages: number }) => {
    setNumPages(total);
    // Record page 1 on opening. Without this a one-page PDF could never be completed.
    if (highestPageRead < 1) {
      setHighestPageRead(1);
      syncProgress({
        ...(activeAsset ? { asset_reference: activeAsset.reference } : {}),
        highest_page_read: 1,
      });
    }
  };

  const handlePageChange = async (newPage: number) => {
    if (newPage < 1 || newPage > numPages) return;
    setPageNumber(newPage);

    if (newPage > highestPageRead) {
      setHighestPageRead(newPage);
      await syncProgress({
        ...(activeAsset ? { asset_reference: activeAsset.reference } : {}),
        highest_page_read: newPage,
      });
    }
  };

  const handleMediaProgress = async (highestSecond: number, completed: boolean) => {
    if (!activeAsset) return;
    await syncProgress({
      asset_reference: activeAsset.reference,
      highest_second_watched: highestSecond,
      completed,
    });
  };

  const displayPercent = useMemo(() => {
    if (isCompleted) return 100;
    if ((!activeAsset || activeAsset.asset_type === "pdf") && numPages > 0) {
      const pdfPercent = Math.min(
        100,
        Math.round((Math.max(highestPageRead, pageNumber) / numPages) * 100)
      );
      return Math.max(overallPercent, pdfPercent);
    }
    return overallPercent;
  }, [isCompleted, activeAsset, numPages, highestPageRead, pageNumber, overallPercent]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-7rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
      </div>
    );
  }

  if (error || !sop) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-7rem)] text-center">
        <p className="text-red-500 mb-4">{error || "SOP not found."}</p>
        <button
          onClick={() => router.back()}
          className="text-brand-700 hover:underline flex items-center"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
        </button>
      </div>
    );
  }

  const pdfFileUrl =
    activeAsset?.asset_type === "pdf" ? activeAsset.file : sop.file;

  return (
    <div className="w-full space-y-3 h-[calc(100vh-7rem)] flex flex-col">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-end gap-3 flex-shrink-0">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <button
              onClick={() => router.back()}
              className="text-stone-400 hover:text-brand-700 flex items-center text-[11px] font-semibold uppercase tracking-wide transition-colors group"
            >
              <div className="w-5 h-5 rounded bg-stone-100 flex items-center justify-center mr-1.5 group-hover:bg-brand-50 group-hover:text-brand-700 transition-colors">
                <ArrowLeft className="h-3 w-3" />
              </div>
              Back
            </button>
            <div className="h-3 w-px bg-stone-200" />
            <Badge className="bg-brand-50 text-brand-700 border-brand-100 font-semibold uppercase tracking-wide text-[11px] px-1.5 py-0 rounded">
              {activeAsset ? activeAsset.asset_type.toUpperCase() : "PDF"} Viewer
            </Badge>
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide">
              {sop.code}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-brand-700 leading-none">
              {sop.title}
            </h1>
            <p className="text-stone-500 font-medium text-xs truncate max-w-sm hidden md:block">
              {sop.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isCompleted && badgeRef && (
            <Link
              href={badgesPath}
              className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3 py-2 rounded text-xs font-semibold transition-colors"
            >
              <Award className="w-4 h-4 text-amber-600" />
              Badge Earned
            </Link>
          )}
          <div className="flex items-center gap-3 bg-white px-3 py-1.5 border border-stone-100 rounded shadow-sm">
            <div className="w-8 h-8 bg-amber-50 text-amber-600 rounded flex items-center justify-center font-semibold border border-amber-100">
              {activeAsset ? getAssetIcon(activeAsset.asset_type) : <FileText className="w-4 h-4" />}
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] uppercase font-semibold text-stone-400 tracking-wider mb-0.5 leading-none">
                Progress
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-brand-700 leading-none">
                  {displayPercent}%
                </span>
                {(isCompleted || displayPercent === 100) && (
                  <CheckCircle className="w-3.5 h-3.5 text-brand-500" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Format Switcher Tabs */}
      {activeAssets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          {activeAssets.map((asset, idx) => {
            const isSelected = asset.reference === selectedAssetRef;
            const assetPct =
              sop.progress?.asset_progress?.[asset.reference]?.percent ?? 0;
            return (
              <button
                key={asset.reference}
                type="button"
                onClick={() => handleSelectAsset(asset)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded text-xs font-semibold border transition-all ${
                  isSelected
                    ? "bg-brand-700 text-white border-brand-700 shadow-sm"
                    : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                }`}
              >
                {getAssetIcon(asset.asset_type)}
                <span>
                  {asset.title ||
                    `${asset.asset_type.toUpperCase()} ${
                      activeAssets.filter((a) => a.asset_type === asset.asset_type)
                        .length > 1
                        ? idx + 1
                        : ""
                    }`.trim()}
                </span>
                {assetPct > 0 && (
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-brand-50 text-brand-700"
                    }`}
                  >
                    {assetPct}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Container */}
      <div className="bg-white rounded border border-stone-100 shadow-sm overflow-hidden flex flex-col flex-1 relative">
        <div className="bg-stone-50/80 border-b border-stone-100 p-3 flex-shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide">
              Completion Tracker
            </span>
            <span className="text-[11px] font-semibold text-brand-700">
              {displayPercent}%
            </span>
          </div>
          <div className="w-full bg-stone-200/50 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-amber-500 h-1.5 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${displayPercent}%` }}
            />
          </div>
        </div>

        {activeAsset &&
        (activeAsset.asset_type === "video" || activeAsset.asset_type === "audio") ? (
          <MediaPlayer
            type={activeAsset.asset_type}
            src={activeAsset.file}
            title={activeAsset.title || sop.title}
            initialSecond={
              sop.progress?.asset_progress?.[activeAsset.reference]
                ?.highest_second_watched ?? 0
            }
            durationSeconds={activeAsset.duration_seconds}
            isCompleted={
              isCompleted ||
              (sop.progress?.asset_progress?.[activeAsset.reference]?.percent ?? 0) >=
                100
            }
            isUpdatingProgress={isUpdatingProgress}
            onProgressUpdate={handleMediaProgress}
          />
        ) : pdfFileUrl ? (
          <PDFViewer
            file={pdfFileUrl}
            numPages={numPages}
            pageNumber={pageNumber}
            windowWidth={windowWidth}
            isUpdatingProgress={isUpdatingProgress}
            onDocumentLoadSuccess={handlePdfLoaded}
            handlePageChange={handlePageChange}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-stone-500 p-5">
            No media file is attached to this SOP yet.
          </div>
        )}
      </div>
    </div>
  );
}
