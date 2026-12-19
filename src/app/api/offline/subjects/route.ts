import {
  getOfflineBearerToken,
  offlineJson,
  offlineOptions,
} from "@/lib/offline-download-http";
import { getOfflineSubjects } from "@/server/services/offline-downloads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS() {
  return offlineOptions();
}

export async function GET(request: Request) {
  const token = getOfflineBearerToken(request);
  if (!token) return offlineJson({ error: "A valid download token is required." }, 401);

  try {
    const subjects = await getOfflineSubjects(token);
    if (!subjects) return offlineJson({ error: "The download token is invalid or expired." }, 401);

    return offlineJson({ subjects });
  } catch (error) {
    console.error("[offline] subject catalog request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return offlineJson({ error: "The resource service is temporarily unavailable. Try again later." }, 503);
  }
}
