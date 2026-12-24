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
  Check,
  FileText,
  Video,
  Headphones,
} from "lucide-react";

import { getAuthSop, Sops } from "@/services/sops";
import { SOPAsset } from "@/services/sopassets";
import { updateSOPProgressBySOP } from "@/services/sopprogress";
import MediaPlayer from "@/components/sops/MediaPlayer";

const PDFViewer = dynamic(() => import("@/components/sops/PDFViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 bg-stone-50 rounded-lg flex items-center justify-center text-stone-400 border border-stone-200">
      <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading the document...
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

// Past this many pages, a block for each would be too thin to see.
const MAX_BLOCKS = 40;

/** How far into the document someone is: a block for each page, filled once read. */
function PageBar({ pages, read, current }: { pages: number; read: number; current: number }) {
  if (pages > MAX_BLOCKS) {
    return (
      <div aria-hidden className="h-1.5 shrink-0 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full bg-brand-700" style={{ width: `${(100 * read) / pages}%` }} />
      </div>
    );
  }
  return (
    <div aria-hidden className="flex shrink-0 gap-1">
      {Array.from({ length: pages }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 flex-1 rounded-full ${i < read ? "bg-brand-700" : "bg-stone-200"} ${
            i + 1 === current ? "ring-2 ring-brand-700/30" : ""
          }`}
        />
      ))}
    </div>
  );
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
      setWindowWidth(Math.min(window.innerWidth - 42, 800));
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
    queryClient.invalidateQueries({ queryKey: ["assigned-sops"] });
    queryClient.invalidateQueries({ queryKey: ["reports"] });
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

  const isPdf = !activeAsset || activeAsset.asset_type === "pdf";

  return (
    <div className="mx-auto flex -mb-20 h-[calc(100dvh-6rem)] min-h-[420px] w-full max-w-5xl flex-col gap-3 md:h-[calc(100dvh-5.5rem)]">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-1 text-[13px] text-stone-600 hover:text-brand-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back
          </button>
          <h1 className="break-words text-xl font-semibold leading-tight text-stone-900 sm:text-2xl">{sop.title}</h1>
          <p className="text-sm text-stone-600">{sop.code}</p>
        </div>
        {isCompleted ? (
          <p className="flex items-center gap-1.5 text-sm font-medium text-brand-700">
            <Check className="h-[18px] w-[18px]" aria-hidden /> You have read this
            {badgeRef && (
              <Link href={badgesPath} className="ml-2 underline underline-offset-2 hover:no-underline">
                See your badge
              </Link>
            )}
          </p>
        ) : (
          <p className="text-sm font-medium text-stone-900">{displayPercent}% done</p>
        )}
      </div>

      {activeAssets.length > 1 && (
        <div role="group" aria-label="Formats" className="flex shrink-0 gap-5 overflow-x-auto border-b border-stone-200">
          {activeAssets.map((asset) => {
            const isSelected = asset.reference === selectedAssetRef;
            const sameType = activeAssets.filter((a) => a.asset_type === asset.asset_type);
            const typeName = { pdf: "PDF", video: "Video", audio: "Audio" }[asset.asset_type] ?? asset.asset_type;
            const assetPct = sop.progress?.asset_progress?.[asset.reference]?.percent ?? 0;
            return (
              <button
                key={asset.reference}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectAsset(asset)}
                className={`flex items-center gap-2 whitespace-nowrap border-b-2 py-2 text-sm ${
                  isSelected
                    ? "border-brand-700 font-semibold text-brand-700"
                    : "border-transparent font-medium text-stone-600 hover:text-stone-900"
                }`}
              >
                {getAssetIcon(asset.asset_type)}
                {asset.title || (sameType.length > 1 ? `${typeName} ${sameType.indexOf(asset) + 1}` : typeName)}
                {assetPct > 0 && <span className="font-normal">{assetPct}%</span>}
              </button>
            );
          })}
        </div>
      )}

      {isPdf && numPages > 0 && <PageBar pages={numPages} read={isCompleted ? numPages : highestPageRead} current={pageNumber} />}

      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-stone-200 bg-white">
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
            No file is attached to this SOP yet.
          </div>
        )}
      </div>
    </div>
  );
}
