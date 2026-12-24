import { NextRequest, NextResponse } from "next/server";

const CATEGORIES = [
  ["Cafes", "cafes", "Coffee", "Rooftop, aesthetic, budget & work-friendly cafes"],
  ["Restaurants", "restaurants", "UtensilsCrossed", "Rajasthani thali, fine dining & family spots"],
  ["Tourist Places", "tourist-places", "Landmark", "Forts, palaces, museums & iconic heritage"],
  ["Hotels", "hotels", "Building2", "Heritage havelis, boutique & budget stays"],
  ["Resorts", "resorts", "Palmtree", "Luxury retreats & pool resorts near Kukas"],
  ["Villas", "villas", "Home", "Private pool villas & staycation farmhouses"],
  ["Movies", "movies", "Film", "Multiplexes, iconic cinemas & showtime deals"],
  ["Events", "events", "Calendar", "Live music, stand-up comedy & city festivals"],
  ["Shopping", "shopping", "ShoppingBag", "Malls, lifestyle stores & Jaipur boutiques"],
  ["Gaming Zones", "gaming-zones", "Gamepad2", "PS5 lounges, VR arenas, bowling & arcades"],
  ["Adventure", "adventure", "Mountain", "Ziplining, ATV rides, treks & safaris"],
  ["Travel", "travel", "Compass", "Weekend getaways, heritage walks & day tours"],
  ["Nightlife", "nightlife", "Music", "Rooftop lounges, DJ nights & late-night vibes"],
  ["Street Food", "street-food", "Flame", "Kachori, lassi, chaat & Old City legends"],
  ["Photography Spots", "photography-spots", "Camera", "Sunrise arches, sunset forts & photo trails"],
  ["Parks and Gardens", "parks-and-gardens", "Trees", "Lush gardens, jogging loops & picnic lawns"],
  ["Sports and Turf", "sports-and-turf", "Trophy", "Box cricket, football turfs & pickleball"],
  ["Education and Libraries", "education-and-libraries", "BookOpen", "24/7 reading rooms, study cafes & libraries"],
  ["Salons and Spas", "salons-and-spas", "Scissors", "Grooming studios, wellness spas & styling"],
  ["Gyms and Fitness", "gyms-and-fitness", "Dumbbell", "CrossFit boxes, yoga studios & gyms"],
  ["Home Services", "home-services", "Wrench", "Cleaning, AC repair, electrical & carpentry"],
  ["Electronics and Repairs", "electronics-and-repairs", "Laptop", "Laptop chargers, phone repairs & tech shops"],
  ["PG and Rental Properties", "pg-and-rental-properties", "KeyRound", "Student PGs, coliving & furnished flats"],
  ["Party Venues", "party-venues", "PartyPopper", "Birthday terraces, poolside lawns & halls"],
  ["Transportation", "transportation", "Car", "Self-drive rentals, bikes & city transfers"],
  ["Local Markets", "local-markets", "Store", "Johari Bazaar, Bapu Bazaar & handicrafts"],
  ["Coworking Spaces", "coworking-spaces", "Briefcase", "Day passes, cabins & fast WiFi desks"],
  ["Temples and Heritage", "temples-and-heritage", "Sparkles", "Historic temples, stepwells & sacred sites"],
  ["Jobs and Internships", "jobs-and-internships", "GraduationCap", "Local Jaipur startups, roles & internships"],
  ["Pet Services", "pet-services", "PawPrint", "Grooming, boarding, cafes & pet stores (no vet)"],
].map(([name, slug, icon_name, description], idx) => ({
  id: idx + 1,
  name,
  slug,
  icon_name,
  description,
  is_featured: idx < 15,
  listing_count: 0,
  subcategories: [],
}));

async function proxyIfConfigured(req: NextRequest, pathParts: string[]) {
  const backend = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_BACKEND_URL;
  if (!backend) return null;

  const targetUrl = `${backend.replace(/\/$/, "")}/api/v1/${pathParts.join("/")}${req.nextUrl.search}`;
  const headers = new Headers();
  const auth = req.headers.get("authorization");
  const ct = req.headers.get("content-type");
  if (auth) headers.set("authorization", auth);
  if (ct) headers.set("content-type", ct);

  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  const resp = await fetch(targetUrl, { method: req.method, headers, body, cache: "no-store" });
  const text = await resp.text();
  return new NextResponse(text, {
    status: resp.status,
    headers: { "content-type": resp.headers.get("content-type") || "application/json" },
  });
}

async function handleRequest(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const proxied = await proxyIfConfigured(req, path);
  if (proxied) return proxied;

  const route = path.join("/");

  if (route === "health") {
    return NextResponse.json({
      status: "ok",
      app: "Find Everything",
      mode: "vercel_frontend_fallback",
      listings_seeded: 0,
      categories_count: 30,
    });
  }

  if (route === "categories") {
    return NextResponse.json(CATEGORIES);
  }

  if (route === "homepage") {
    return NextResponse.json({
      stats: {
        total_listings: 0,
        categories_count: 30,
        verified_destinations: 0,
        live_deals_count: 0,
      },
      categories: CATEGORIES,
      trending: [],
      tourist_places: [],
      cafes_and_restaurants: [],
      hidden_gems: [],
      live_deals: [],
      weekend_getaways: [],
    });
  }

  if (route === "listings" || route.startsWith("listings")) {
    return NextResponse.json({ items: [], total: 0, page: 1, limit: 24, pages: 1 });
  }

  if (route === "deals") {
    return NextResponse.json({ deals: [], coupons: [] });
  }

  if (route === "search/autocomplete") {
    const q = (req.nextUrl.searchParams.get("q") || "").toLowerCase();
    return NextResponse.json({
      listings: [],
      categories: CATEGORIES.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 4),
      areas: [],
    });
  }

  if (route === "search/trending") {
    return NextResponse.json({
      queries: [
        "Best rooftop cafes in Jaipur",
        "Affordable hotels near Hawa Mahal",
        "Weekend trips from Jaipur",
      ],
    });
  }

  if (route === "flagship/city-pulse") {
    return NextResponse.json({
      city: "Jaipur",
      generated_at: new Date().toISOString(),
      freshness_note: "Connect FastAPI backend via BACKEND_API_URL to display live database markers.",
      markers: [],
      active_deals: [],
    });
  }

  if (route === "flagship/timefit" || route === "flagship/product-finder") {
    return NextResponse.json({ items: [], total: 0 });
  }

  if (route === "deal-requests/public-preview" || route === "cities" || route === "locations") {
    return NextResponse.json([]);
  }

  if (route === "newsletter") {
    return NextResponse.json({ message: "Subscribed! (Preview mode — connect FastAPI backend for persistent DB storage.)" });
  }

  if (route === "ai/chat") {
    return NextResponse.json({
      conversation_id: 1,
      reply:
        "Find AI is running in Vercel frontend preview mode (no external FastAPI backend connected yet). Deploy the `/backend` service and set `BACKEND_API_URL` in Vercel Environment Variables to query your live database!",
      provider_used: "vercel_preview",
      recommendations: [],
      budget_breakdown: null,
      follow_up_questions: ["List a Business", "Browse 30 Categories"],
    });
  }

  return NextResponse.json(
    {
      detail:
        "FastAPI backend is not connected to this Vercel preview yet. Set BACKEND_API_URL (or NEXT_PUBLIC_API_URL) in Vercel Project Settings to enable live database writes, login & bookings.",
    },
    { status: 503 }
  );
}

export { handleRequest as GET, handleRequest as POST, handleRequest as PUT, handleRequest as DELETE };
