import type { Metadata } from "next";
import { OfflinePreview } from "@/components/offline-preview/offline-preview";

export const metadata: Metadata = {
  title: "Offline app preview",
  description: "Preview the ExamPrep mobile study experience.",
};

export default function OfflinePreviewPage() {
  return <OfflinePreview />;
}
