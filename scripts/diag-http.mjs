// Drives the real NextAuth credentials flow against a running dev server.
const BASE = process.env.DIAG_BASE ?? "http://localhost:3111";

const jar = new Map();

function saveCookies(res) {
  for (const raw of res.headers.getSetCookie?.() ?? []) {
    const [pair] = raw.split(";");
    const eq = pair.indexOf("=");
    jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}

function cookieHeader() {
  return [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
}

async function main() {
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  saveCookies(csrfRes);
  const { csrfToken } = await csrfRes.json();
  console.log("csrfToken:", csrfToken?.slice(0, 16), "...");
  console.log("cookies after csrf:", [...jar.keys()]);

  const body = new URLSearchParams({
    csrfToken,
    email: "grace@example.com",
    password: "Student@12345",
    json: "true",
  });

  const cbRes = await fetch(`${BASE}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: cookieHeader(),
    },
    body,
  });
  saveCookies(cbRes);
  console.log("\n--- callback ---");
  console.log("status:", cbRes.status);
  console.log("location:", cbRes.headers.get("location"));
  console.log("body:", (await cbRes.text()).slice(0, 400));
  console.log("cookies now:", [...jar.keys()]);

  const sessRes = await fetch(`${BASE}/api/auth/session`, {
    headers: { Cookie: cookieHeader() },
  });
  console.log("\n--- session ---");
  console.log("status:", sessRes.status);
  console.log("body:", await sessRes.text());
}

main().catch((e) => {
  console.error("diag-http failed:", e);
  process.exit(1);
});
