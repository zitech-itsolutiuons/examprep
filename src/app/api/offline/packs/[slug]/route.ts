import {
  getOfflineBearerToken,
  getOfflineDeviceId,
  offlineJson,
  offlineOptions,
} from "@/lib/offline-download-http";
import { getOfflineQuestionPack } from "@/server/services/offline-downloads";

type Params = { params: { slug: string } };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS() {
  return offlineOptions();
}

export async function GET(request: Request, { params }: Params) {
  const token = getOfflineBearerToken(request);
  if (!token) return offlineJson({ error: "A valid download token is required." }, 401);
  const deviceId = getOfflineDeviceId(request);
  if (!deviceId) return offlineJson({ error: "A valid device identifier is required." }, 400);

  try {
    const pack = await getOfflineQuestionPack(token, deviceId, params.slug);
    if ("unavailable" in pack) {
      return offlineJson({ error: "This subject is not available for offline download." }, 404);
    }
    if (!pack.ok) {
      return pack.reason === "device-mismatch"
        ? offlineJson({ error: "This download token is already used by another device." }, 403)
        : offlineJson({ error: "The download token is invalid or expired." }, 401);
    }
    if (pack.questions.length === 0) {
      return offlineJson({ error: "This subject has no active questions to download." }, 404);
    }

    return offlineJson(pack);
  } catch (error) {
    console.error("[offline] question pack request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return offlineJson({ error: "The resource service is temporarily unavailable. Try again later." }, 503);
  }
}
