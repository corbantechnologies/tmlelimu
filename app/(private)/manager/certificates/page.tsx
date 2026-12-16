"use client";

import { useState } from "react";

import { useFetchSOPCertificates } from "@/hooks/sopcertificates/actions";
import { downloadSOPCertificate } from "@/services/sopcertificates";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { Award, Download, Calendar, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function SOPCertificatesPage() {
  const headers = useAxiosAuth();
  const [downloadingCert, setDownloadingCert] = useState<string | null>(null);
  const { data: certificates, isLoading } = useFetchSOPCertificates();

  const handleDownloadCertificate = async (reference: string) => {
    setDownloadingCert(reference);
    try {
      await downloadSOPCertificate(reference, headers);
    } catch (err) {
      console.error("Failed to download certificate:", err);
    } finally {
      setDownloadingCert(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 w-full space-y-8 animate-in fade-in duration-500">
        <div className="space-y-3">
          <Skeleton className="h-8 w-64 rounded" />
          <Skeleton className="h-4 w-96 rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-24 rounded" />
          <Skeleton className="h-24 rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 rounded" />
          ))}
        </div>
      </div>
    );
  }

  const certList = certificates || [];

  const latestCertDate = certList.length > 0
    ? new Date(Math.max(...certList.map(c => new Date(c.issued_at).getTime()))).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    : "No issuances";

  return (
    <div className="p-6 md:p-8 w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 mb-1">
          <Badge className="bg-amber-50 text-amber-700 border border-amber-100 font-semibold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded">
            Credentials
          </Badge>
          <span className="text-stone-300">•</span>
          <span className="text-xs font-semibold text-stone-400 uppercase tracking-widest">
            Achievements
          </span>
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-brand-700">My Certificates</h1>
        <p className="text-sm text-stone-500 font-medium max-w-2xl mt-1">
          View and download dynamic high-fidelity certificates representing your standard operating procedure completions and compliance clearances.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Total Earned */}
        <div className="bg-white border border-stone-150 rounded p-4 shadow-sm hover:shadow-md hover:border-amber-100 transition-all duration-300 flex items-center gap-3.5 group">
          <div className="p-2.5 rounded bg-amber-50 text-amber-600 group-hover:scale-105 transition-transform duration-300">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-widest leading-none">Total Certificates</p>
            <h3 className="text-lg font-semibold text-stone-800 mt-1">{certList.length} Earned</h3>
          </div>
        </div>

        {/* Latest Completed */}
        <div className="bg-white border border-stone-150 rounded p-4 shadow-sm hover:shadow-md hover:border-brand-100 transition-all duration-300 flex items-center gap-3.5 group">
          <div className="p-2.5 rounded bg-brand-50 text-brand-700 group-hover:scale-105 transition-transform duration-300">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-widest leading-none">Latest Issuance</p>
            <h3 className="text-lg font-semibold text-stone-800 mt-1">{latestCertDate}</h3>
          </div>
        </div>
      </div>

      {/* Certificates Grid */}
      {certList.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {certList.map((cert) => (
            <Card key={cert.id} className="border border-stone-150 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden bg-white group hover:border-amber-100 rounded">
              <div className="p-5 flex-1 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="p-2.5 bg-amber-50 rounded text-amber-600 border border-amber-100 group-hover:bg-amber-100 transition-colors">
                    <Award className="w-6 h-6" />
                  </div>
                  <Badge variant="outline" className="bg-brand-50 text-brand-700 border-brand-100 px-2 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider">
                    Verified
                  </Badge>
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-stone-900 line-clamp-1 group-hover:text-brand-700 transition-colors" title={cert.sop.title}>
                    {cert.sop.title}
                  </h3>
                  <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-widest leading-none">
                    Code: {cert.sop.code}
                  </p>
                </div>

                <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed flex-1">
                  {cert.sop.description || "No description provided for this SOP document."}
                </p>

                <div className="pt-3 border-t border-stone-100 flex flex-col gap-1 text-[10px] text-stone-400 font-semibold uppercase tracking-wider">
                  <div className="flex justify-between items-center">
                    <span>Issued Date</span>
                    <span className="text-stone-600 font-medium">
                      {new Date(cert.issued_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Verification Code</span>
                    <span className="text-stone-600 font-mono font-medium truncate max-w-[150px]">
                      {cert.code}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5 pt-0">
                <button
                  onClick={() => handleDownloadCertificate(cert.reference)}
                  disabled={downloadingCert === cert.reference}
                  className="w-full h-10 bg-brand-700 hover:bg-brand-800 text-white rounded text-xs font-semibold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-brand-900/10 cursor-pointer disabled:opacity-50"
                >
                  {downloadingCert === cert.reference ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Download PDF Certificate
                </button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="bg-stone-50/50 border-2 border-dashed border-stone-200 rounded p-16 text-center space-y-4 max-w-3xl mx-auto">
          <div className="w-16 h-16 bg-white rounded shadow-sm border border-stone-100 flex items-center justify-center text-stone-400 mx-auto">
            <Award className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-stone-900">No Certificates Earned Yet</h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              Once you complete reading an assigned SOP up to 100%, your certificate of completion will be generated and shown here.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
