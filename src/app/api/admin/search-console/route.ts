import crypto from "node:crypto";
import { NextResponse } from "next/server";

interface SearchConsoleDay {
  date: string;
  clicks: number;
  impressions: number;
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getGoogleAccessToken(
  clientEmail: string,
  privateKeyPem: string
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );

  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  const signature = base64Url(signer.sign(privateKeyPem));
  const jwt = `${signingInput}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error("Google OAuth2 token exchange failed.");
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error("Missing Google OAuth2 access token.");
  }
  return tokenJson.access_token;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedSite = searchParams.get("siteUrl")?.trim();
  const clientEmail = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL?.trim();
  const rawKey = process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY;
  const siteUrl =
    requestedSite ||
    process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://vvproperties.in/";

  if (!clientEmail || !rawKey) {
    return NextResponse.json({
      connected: false,
      siteUrl,
      days: [] as SearchConsoleDay[],
      totalClicks: 0,
      totalImpressions: 0,
      message:
        "Google Search Console service account keys are not set in .env.local yet.",
    });
  }

  try {
    const privateKeyPem = rawKey.replace(/\\n/g, "\n");
    const accessToken = await getGoogleAccessToken(clientEmail, privateKeyPem);

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 13);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    const queryUrl = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
      siteUrl
    )}/searchAnalytics/query`;

    const gscRes = await fetch(queryUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate: fmt(start),
        endDate: fmt(end),
        dimensions: ["date"],
        rowLimit: 30,
      }),
    });

    if (!gscRes.ok) {
      const errBody = await gscRes.text();
      return NextResponse.json({
        connected: false,
        siteUrl,
        days: [] as SearchConsoleDay[],
        totalClicks: 0,
        totalImpressions: 0,
        message: `Google Search Console API error (${gscRes.status}): verify service account permissions on ${siteUrl}. ${errBody.slice(0, 140)}`,
      });
    }

    const data = (await gscRes.json()) as {
      rows?: Array<{
        keys?: string[];
        clicks?: number;
        impressions?: number;
      }>;
    };

    const days: SearchConsoleDay[] = (data.rows || []).map((row) => ({
      date: row.keys?.[0] || "",
      clicks: Number(row.clicks || 0),
      impressions: Number(row.impressions || 0),
    }));

    const totalClicks = days.reduce((s, d) => s + d.clicks, 0);
    const totalImpressions = days.reduce((s, d) => s + d.impressions, 0);

    return NextResponse.json({
      connected: true,
      siteUrl,
      days,
      totalClicks,
      totalImpressions,
    });
  } catch (err) {
    return NextResponse.json({
      connected: false,
      siteUrl,
      days: [] as SearchConsoleDay[],
      totalClicks: 0,
      totalImpressions: 0,
      message:
        err instanceof Error
          ? err.message
          : "Unable to query Google Search Console.",
    });
  }
}
