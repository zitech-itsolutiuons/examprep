import { NextResponse } from "next/server";

import { OFFLINE_DOWNLOAD_TOKEN_PATTERN } from "@/lib/offline-download-token";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, X-ExamPrep-Device-Id",
  "Access-Control-Max-Age": "600",
  "Cache-Control": "no-store",
};

export function offlineJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: corsHeaders });
}

export function offlineOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export function getOfflineBearerToken(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  const token = authorization.slice("Bearer ".length).trim();
  return OFFLINE_DOWNLOAD_TOKEN_PATTERN.test(token) ? token : null;
}

export function getOfflineDeviceId(request: Request) {
  const deviceId = request.headers.get("x-examprep-device-id")?.trim();
  return deviceId && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(deviceId)
    ? deviceId
    : null;
}
