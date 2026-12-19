import {
  getOfflineBearerToken,
  getOfflineDeviceId,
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
  const deviceId = getOfflineDeviceId(request);
  if (!deviceId) return offlineJson({ error: "A valid device identifier is required." }, 400);

  try {
    const result = await getOfflineSubjects(token, deviceId);
    if (!result.ok) {
      return result.reason === "device-mismatch"
        ? offlineJson({ error: "This download token is already used by another device." }, 403)
        : offlineJson({ error: "The download token is invalid or expired." }, 401);
    }

    return offlineJson({ subjects: result.subjects });
  } catch (error) {
    console.error("[offline] subject catalog request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return offlineJson({ error: "The resource service is temporarily unavailable. Try again later." }, 503);
  }
}
