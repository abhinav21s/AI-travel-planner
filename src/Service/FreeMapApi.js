const PLACEHOLDER_IMAGE = "/images/main_img_placeholder.jpg";

export const isPlaceholderImage = (url) => !url || url === PLACEHOLDER_IMAGE;

export const getOpenStreetMapUrl = (lat, lng, zoom = 15) =>
  `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`;

export const getOpenStreetMapEmbedUrl = (lat, lng, zoomDelta = 0.01) => {
  const south = Number(lat) - zoomDelta;
  const west = Number(lng) - zoomDelta;
  const north = Number(lat) + zoomDelta;
  const east = Number(lng) + zoomDelta;

  return `https://www.openstreetmap.org/export/embed.html?bbox=${west}%2C${south}%2C${east}%2C${north}&layer=mapnik&marker=${lat}%2C${lng}`;
};

export const getOpenStreetMapDirectionsUrl = (fromLat, fromLng, toLat, toLng) =>
  `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${fromLat}%2C${fromLng}%3B${toLat}%2C${toLng}`;

export const searchNominatim = async (query, limit = 1) => {
  if (!query) return [];

  const params = new URLSearchParams({
    q: query,
    format: "json",
    addressdetails: "1",
    limit: String(limit),
  });

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      headers: {
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) return [];
  return response.json();
};

export const getPlaceCoordinates = async (name, city = "") => {
  const results = await searchNominatim(`${name || ""} ${city || ""}`.trim(), 1);
  const match = results?.[0];

  if (!match) return null;

  return {
    lat: Number(match.lat),
    lng: Number(match.lon),
    address: match.display_name,
  };
};

export const getWikimediaImage = async (query) => {
  if (!query) return null;

  try {
    const cleanQuery = query.replace(/[^\w\s]/gi, '').trim();
    const searchQueries = [
      cleanQuery,
      `${cleanQuery} landmark`,
      `${cleanQuery} attraction`,
      `${cleanQuery} building`,
      query,
    ];
    
    const uniqueQueries = [...new Set(searchQueries)].filter(Boolean);
    
    for (const q of uniqueQueries) {
      const imageSearchParams = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: `File:${q}`,
        gsrlimit: "15",
        prop: "imageinfo",
        iiprop: "url|size",
        format: "json",
        origin: "*",
      });

      let response = await fetch(
        `https://en.wikipedia.org/w/api.php?${imageSearchParams.toString()}`
      );

      if (response.ok) {
        let data = await response.json();
        let pages = data?.query?.pages ? Object.values(data.query.pages) : [];
        let filteredPages = pages.filter(p => {
          const info = p.imageinfo?.[0];
          if (!info) return false;
          const url = info.url.toLowerCase();
          return (
            (url.endsWith('.jpg') || url.endsWith('.jpeg') || url.endsWith('.webp')) &&
            !url.includes('logo') && 
            !url.includes('icon') &&
            (info.width > 500 || !info.width)
          );
        });
        
        if (filteredPages.length > 0) {
          return filteredPages[0].imageinfo[0].url;
        }
      }

      const pageSearchParams = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: q,
        gsrlimit: "5",
        prop: "pageimages",
        pithumbsize: "1000",
        format: "json",
        origin: "*",
      });

      response = await fetch(
        `https://en.wikipedia.org/w/api.php?${pageSearchParams.toString()}`
      );

      if (response.ok) {
        let data = await response.json();
        let pages = data?.query?.pages ? Object.values(data.query.pages) : [];
        let imageUrl = pages.find(p => p.thumbnail?.source)?.thumbnail?.source;
        if (imageUrl) return imageUrl;
      }
    }
    
    return null;
  } catch (error) {
    console.error("Wikimedia image lookup failed:", error);
    return null;
  }
};

export const getWeather = async (city) => {
  if (!city) return null;
  try {
    const response = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
    if (!response.ok) return null;
    const data = await response.json();
    
    const current = data.current_condition?.[0];
    if (!current) return null;

    return {
      tempC: current.temp_C,
      condition: current.weatherDesc?.[0]?.value,
      humidity: current.humidity,
      windSpeed: current.windspeedKmph,
      feelsLike: current.FeelsLikeC
    };
  } catch (error) {
    console.error("Weather fetch failed:", error);
    return null;
  }
};

export const getPlaceSummary = async (query) => {
  return await getWikimediaSummary(query);
};

export const getWikimediaSummary = async (query) => {
  if (!query) return null;

  try {
    const searchParams = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: query,
      gsrlimit: "1",
      prop: "extracts",
      exintro: "1",
      explaintext: "1",
      exsentences: "3",
      format: "json",
      origin: "*",
    });

    const response = await fetch(
      `https://en.wikipedia.org/w/api.php?${searchParams.toString()}`
    );

    if (!response.ok) return null;

    const data = await response.json();
    const pages = data?.query?.pages ? Object.values(data.query.pages) : [];

    return pages?.[0]?.extract || null;
  } catch (error) {
    console.error("Wikimedia summary lookup failed:", error);
    return null;
  }
};

export const getOsrmRoute = async (from, to, profile = "driving") => {
  if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) return null;

  try {
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/${profile}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&alternatives=true&steps=false&geometries=polyline`
    );

    if (!response.ok) return null;

    const data = await response.json();
    const routes = data?.routes;

    if (!routes || routes.length === 0) return null;

    return routes.map((route, index) => ({
      id: `${profile}-${index}`,
      profile,
      distanceKm: route.distance / 1000,
      durationMin: Math.round(route.duration / 60),
      isAlternative: index > 0,
      geometry: route.geometry
    }));
  } catch (error) {
    console.error("OSRM route lookup failed:", error);
    return null;
  }
};

export const getRouteModes = async (from, to) => {
  const modes = [
    { id: "driving", label: "Drive", costPerKm: 8 },
    { id: "walking", label: "Walk", costPerKm: 0 },
    { id: "cycling", label: "Cycle", costPerKm: 0 },
  ];

  const results = await Promise.all(
    modes.map(async (mode) => {
      const routes = await getOsrmRoute(from, to, mode.id);

      if (!routes) return [];

      return routes.map(route => ({
        ...mode,
        ...route,
        label: route.isAlternative ? `${mode.label} (Alt ${route.id.split('-')[1]})` : mode.label,
        estimatedCost:
          mode.costPerKm > 0
            ? `₹${Math.max(50, Math.round(route.distanceKm * mode.costPerKm))}`
            : "Free",
      }));
    })
  );

  return results.flat().filter(Boolean);
};

export const getNearbyOpenStreetMapPlaces = async (
  lat,
  lng,
  kind = "tourism",
  radius = 3000
) => {
  if (!lat || !lng) return [];

  const filters =
    kind === "hotel"
      ? `node["tourism"="hotel"](around:${radius},${lat},${lng});way["tourism"="hotel"](around:${radius},${lat},${lng});`
      : `node["tourism"](around:${radius},${lat},${lng});way["tourism"](around:${radius},${lat},${lng});node["historic"](around:${radius},${lat},${lng});way["historic"](around:${radius},${lat},${lng});node["leisure"](around:${radius},${lat},${lng});way["leisure"](around:${radius},${lat},${lng});node["amenity"="place_of_worship"](around:${radius},${lat},${lng});way["amenity"="place_of_worship"](around:${radius},${lat},${lng});`;

  const query = `
    [out:json][timeout:20];
    (
      ${filters}
    );
    out center tags 20;
  `;

  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      },
      body: new URLSearchParams({ data: query }),
    });

    if (!response.ok) return [];

    const data = await response.json();

    return (data.elements || [])
      .map((item) => {
        const itemLat = item.lat || item.center?.lat;
        const itemLng = item.lon || item.center?.lon;
        const name = item.tags?.name;

        if (!itemLat || !itemLng || !name) return null;

        return {
          id: item.id,
          name,
          address:
            item.tags?.["addr:full"] ||
            [item.tags?.["addr:street"], item.tags?.["addr:city"]]
              .filter(Boolean)
              .join(", "),
          rating: "N/A",
          location: {
            latitude: itemLat,
            longitude: itemLng,
          },
          osmUrl: getOpenStreetMapUrl(itemLat, itemLng),
        };
      })
      .filter(Boolean);
  } catch (error) {
    console.error("Nearby OpenStreetMap lookup failed:", error);
    return [];
  }
};

export const PLACEHOLDER_MAP_IMAGE = PLACEHOLDER_IMAGE;
