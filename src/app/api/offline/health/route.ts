import { offlineJson, offlineOptions } from "@/lib/offline-download-http";

export function OPTIONS() {
  return offlineOptions();
}

export function GET() {
  return offlineJson({ ok: true });
}
