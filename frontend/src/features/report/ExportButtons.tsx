"use client";

import { useState } from "react";
import { FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import type { ExportFormat } from "./report.api";

interface ExportButtonsProps {
  onExport: (format: ExportFormat) => Promise<void>;
}

/** Tombol unduh laporan ke Excel atau PDF. */
export function ExportButtons({ onExport }: ExportButtonsProps) {
  const toast = useToast();
  const [loading, setLoading] = useState<ExportFormat | null>(null);

  async function handle(format: ExportFormat) {
    setLoading(format);
    try {
      await onExport(format);
      toast.success(format === "xlsx" ? "Laporan Excel diunduh" : "Laporan PDF diunduh");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunduh laporan");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="secondary"
        size="sm"
        loading={loading === "xlsx"}
        disabled={loading !== null}
        onClick={() => handle("xlsx")}
        leftIcon={<FileSpreadsheet className="h-4 w-4" />}
      >
        Unduh Excel
      </Button>
      <Button
        variant="secondary"
        size="sm"
        loading={loading === "pdf"}
        disabled={loading !== null}
        onClick={() => handle("pdf")}
        leftIcon={<FileText className="h-4 w-4" />}
      >
        Unduh PDF
      </Button>
    </div>
  );
}