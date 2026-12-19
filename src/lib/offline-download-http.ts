import { NextResponse } from "next/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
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
  return token.length >= 32 && token.length <= 128 ? token : null;
}
