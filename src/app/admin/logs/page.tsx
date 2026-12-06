"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function AdminLogsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin?tab=logs");
  }, [router]);

  return (
    <div className="min-h-screen bg-[#090D12] text-white flex flex-col items-center justify-center gap-3">
      <Loader2 className="h-6 w-6 animate-spin text-[#38BDF8]" />
      <p className="text-sm text-white/75">Opening Admin Activity Logs...</p>
    </div>
  );
}
