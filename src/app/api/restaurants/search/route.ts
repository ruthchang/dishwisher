import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const maxDuration = 30;

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const apiKey = process.env.GEOAPIFY_API_KEY?.trim();
  if (!apiKey) return NextResponse.json({ error: "Geoapify is not configured. You can still enter manually." }, { status: 501 });
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() || "";
  const city = url.searchParams.get("city")?.trim() || "";
  if (q.length < 2 || q.length > 200 || city.length > 200) return NextResponse.json({ error: "Invalid search query." }, { status: 400 });
  let lat = Number(url.searchParams.get("lat") || "37.287");
  let lon = Number(url.searchParams.get("lng") || "-121.95");
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180) {
    lat = 37.287; lon = -121.95;
  }
  const attribution = { provider: "Geoapify", providerUrl: "https://www.geoapify.com" };
  type Place = { place_id?: string; name?: string; formatted?: string; lat?: number; lon?: number };
  const toMatches = (places: Place[]) => places.filter(p => p.place_id && p.name).map(p => ({ id: p.place_id, name: p.name, address: p.formatted || "", cuisine: "Restaurant", yelpUrl: "", provider: "geoapify", latitude: p.lat, longitude: p.lon }));
  try {
    // Explicit city searches retain worldwide geocoding behavior.
    if (!city) {
      const variants = [...new Set([q, q.replace(/\band\b/gi, "&").replace(/\b(\w+)s\b(?!\s*\w)/g, "$1's"), q.split(/\s+(?:and|&)\s+/i)[0]])].slice(0, 3);
      const nearby = await Promise.allSettled(variants.map(async name => {
        const params = new URLSearchParams({ categories: "catering", name, filter: `circle:${lon},${lat},16093`, bias: `proximity:${lon},${lat}`, limit: "10", apiKey });
        const response = await fetch("https://api.geoapify.com/v2/places?" + params, { signal: AbortSignal.timeout(7000) });
        if (!response.ok) return [];
        const payload = await response.json();
        return toMatches(Array.isArray(payload.features) ? payload.features.map((f: { properties: Place }) => f.properties) : []);
      }));
      const matches = nearby.flatMap(r => r.status === "fulfilled" ? r.value : []);
      const unique = [...new Map(matches.map(m => [m.id, m])).values()];
      if (unique.length) return NextResponse.json({ matches: unique.slice(0, 15), attribution });
    }
    const params = new URLSearchParams({
      text: city ? q + ", " + city : q,
      type: "amenity",
      format: "json",
      limit: "8",
      apiKey,
    });
    if (!city) params.set("bias", `proximity:${lon},${lat}`);
    const response = await fetch("https://api.geoapify.com/v1/geocode/search?" + params, { signal: AbortSignal.timeout(18000) });
    if (!response.ok) return NextResponse.json({ error: response.status === 429 ? "Search limit reached. Try later or enter manually." : `Geoapify restaurant search failed (HTTP ${response.status}). ${response.status === 401 || response.status === 403 ? "Check API key and project restrictions." : "You can enter manually."}` }, { status: 502 });
    const payload = await response.json();
    const results: { place_id?: string; name?: string; formatted?: string; lat?: number; lon?: number; result_type?: string }[] = Array.isArray(payload.results) ? payload.results : [];
    return NextResponse.json({ matches: results.filter(p => p.place_id && p.name && p.result_type === "amenity").map(p => ({ id: p.place_id, name: p.name, address: p.formatted || "", cuisine: "Restaurant", yelpUrl: "", provider: "geoapify", latitude: p.lat, longitude: p.lon })), attribution: { provider: "Geoapify", providerUrl: "https://www.geoapify.com" } });
  } catch (error) {
    const kind = error instanceof Error ? error.name : "UnknownError";
    console.error("Geoapify lookup failed:", kind);
    return NextResponse.json({ error: `Restaurant lookup unavailable (${kind}). You can enter manually.` }, { status: 502 });
  }
}
