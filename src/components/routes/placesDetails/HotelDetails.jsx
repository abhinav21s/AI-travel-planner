import { useCache } from "@/Context/Cache/CacheContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  getNearbyOpenStreetMapPlaces,
  getOpenStreetMapDirectionsUrl,
  getOpenStreetMapEmbedUrl,
  getOpenStreetMapUrl,
  getPlaceCoordinates,
  getRouteModes,
  getWikimediaImage,
  getWikimediaSummary,
  searchNominatim,
} from "@/Service/FreeMapApi";
import {
  Bike,
  Car,
  CloudSun,
  Loader2,
  MapPin,
  Navigation,
  Route,
  Star,
  UserRound,
  Footprints,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./style.css";

const modeIcons = {
  driving: <Car className="h-5 w-5" />,
  walking: <Footprints className="h-5 w-5" />,
  cycling: <Bike className="h-5 w-5" />,
};

const HotelDetails = ({ HotelDetailsPageRef }) => {
  const { selectedHotel } = useCache();
  const { lat, lng } = useParams();
  const navigate = useNavigate();

  const initialLatitude = Number(lat);
  const initialLongitude = Number(lng);

  const [resolvedLocation, setResolvedLocation] = useState({
    lat: Number.isFinite(initialLatitude) ? initialLatitude : 0,
    lng: Number.isFinite(initialLongitude) ? initialLongitude : 0,
  });
  const [weather, setWeather] = useState(null);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [summary, setSummary] = useState("");
  const [imagesMap, setImagesMap] = useState(new Map());
  const [isLoadingNearby, setIsLoadingNearby] = useState(true);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);

  const name = selectedHotel?.name || "Selected hotel";
  const address = selectedHotel?.address;
  const rating = selectedHotel?.rating || "N/A";
  const price =
    selectedHotel?.price ||
    selectedHotel?.price_range ||
    selectedHotel?.estimated_price ||
    "Price not listed";
  const timing =
    selectedHotel?.timings ||
    selectedHotel?.check_in_out ||
    [selectedHotel?.check_in, selectedHotel?.check_out].filter(Boolean).join(" / ") ||
    "Check-in/out varies by hotel";
  const description = selectedHotel?.description;

  const hotelLocation = useMemo(
    () => ({ lat: resolvedLocation.lat, lng: resolvedLocation.lng }),
    [resolvedLocation.lat, resolvedLocation.lng]
  );

  const hasValidLocation = Boolean(resolvedLocation.lat && resolvedLocation.lng);

  useEffect(() => {
    const resolveMissingLocation = async () => {
      if (hasValidLocation || !selectedHotel?.name) return;

      const coords = await getPlaceCoordinates(
        selectedHotel.name,
        selectedHotel.city || selectedHotel.address || ""
      );

      if (coords?.lat && coords?.lng) {
        setResolvedLocation({ lat: coords.lat, lng: coords.lng });
      }
    };

    resolveMissingLocation();
  }, [hasValidLocation, selectedHotel]);

  useEffect(() => {
    const fetchWeather = async () => {
      if (!hasValidLocation || !import.meta.env.VITE_OPENWEATHER_API_KEY) {
        return;
      }

      try {
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${resolvedLocation.lat}&lon=${resolvedLocation.lng}&appid=${import.meta.env.VITE_OPENWEATHER_API_KEY}&units=metric`
        );
        const data = await response.json();
        if (response.ok) setWeather(data);
      } catch (error) {
        console.error("Error fetching weather:", error);
      }
    };

    fetchWeather();
  }, [hasValidLocation, resolvedLocation.lat, resolvedLocation.lng]);

  useEffect(() => {
    getWikimediaSummary(`${name} ${selectedHotel?.city || ""}`).then((text) => {
      setSummary(text || "");
    });
  }, [name, selectedHotel?.city]);

  useEffect(() => {
    const fetchNearby = async () => {
      setIsLoadingNearby(true);
      let places = await getNearbyOpenStreetMapPlaces(
        resolvedLocation.lat,
        resolvedLocation.lng,
        "tourism",
        12000
      );

      if (places.length < 3) {
        const fallbackResults = await searchNominatim(
          `tourist attractions ${selectedHotel?.city || address || name}`,
          6
        );
        const fallbackPlaces = fallbackResults.map((result) => ({
          id: `search-${result.place_id}`,
          name: result.display_name.split(",")[0],
          address: result.display_name,
          rating: "N/A",
          location: {
            latitude: Number(result.lat),
            longitude: Number(result.lon),
          },
          osmUrl: getOpenStreetMapUrl(result.lat, result.lon),
        }));
        places = [...places, ...fallbackPlaces];
      }

      const firstPlaces = places.slice(0, 9);
      setNearbyPlaces(firstPlaces);
      setSelectedPlace(firstPlaces[0] || null);
      setIsLoadingNearby(false);
    };

    if (hasValidLocation) fetchNearby();
  }, [hasValidLocation, resolvedLocation.lat, resolvedLocation.lng, selectedHotel?.city, address, name]);

  useEffect(() => {
    nearbyPlaces.forEach((place) => {
      if (!imagesMap.has(place.id)) {
        getWikimediaImage(place.name).then((imageUrl) => {
          setImagesMap((prev) =>
            new Map(prev).set(place.id, imageUrl || "/images/main_img_placeholder.jpg")
          );
        });
      }
    });
  }, [nearbyPlaces, imagesMap]);

  useEffect(() => {
    const fetchRoutes = async () => {
      if (!selectedPlace) {
        setRoutes([]);
        return;
      }

      setIsLoadingRoutes(true);
      const modeRoutes = await getRouteModes(hotelLocation, {
        lat: selectedPlace.location.latitude,
        lng: selectedPlace.location.longitude,
      });
      setRoutes(modeRoutes);
      setIsLoadingRoutes(false);
    };

    fetchRoutes();
  }, [hotelLocation, selectedPlace]);

  const weatherText = weather
    ? `${Math.round(weather.main?.temp)}°C, ${weather.weather?.[0]?.description}`
    : "Weather unavailable";

  const openOsm = (itemLat = resolvedLocation.lat, itemLng = resolvedLocation.lng) => {
    window.open(getOpenStreetMapUrl(itemLat, itemLng), "_blank");
  };

  const openDirections = () => {
    if (!selectedPlace) return;
    window.open(
        getOpenStreetMapDirectionsUrl(
        resolvedLocation.lat,
        resolvedLocation.lng,
        selectedPlace.location.latitude,
        selectedPlace.location.longitude
      ),
      "_blank"
    );
  };

  const reviewNotes = [
    {
      title: "Location",
      text: selectedPlace
        ? `Good base for visiting ${selectedPlace.name} and nearby attractions.`
        : "Good base for nearby sightseeing.",
    },
    {
      title: "Planning",
      text: `Current weather near the hotel is ${weatherText}. Check conditions before leaving.`,
    },
    {
      title: "Access",
      text: routes[0]
        ? `Fastest available mode shown here is about ${routes[0].durationMin} minutes.`
        : "Select a nearby place to compare travel modes.",
    },
  ];

  return (
    <div ref={HotelDetailsPageRef} className="py-6">
      <Button variant="outline" onClick={() => navigate(-1)} className="mb-5">
        Back
      </Button>

      <section className="hotel-details space-y-3 text-center">
        <h1 className="text-3xl md:text-5xl font-black bg-gradient-to-b from-blue-400 to-blue-700 bg-clip-text text-transparent">
          {name}
        </h1>
        {description && (
          <p className="mx-auto max-w-3xl text-primary/80">{description}</p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-primary/80">
          <span className="rounded-md bg-foreground/10 px-3 py-1">Rating: {rating}</span>
          <span className="rounded-md bg-foreground/10 px-3 py-1">Price: {price}</span>
          <span className="rounded-md bg-foreground/10 px-3 py-1">Timing: {timing}</span>
          <span className="rounded-md bg-foreground/10 px-3 py-1">{weatherText}</span>
        </div>
        {address && (
          <p className="mx-auto max-w-3xl text-sm text-primary/70">{address}</p>
        )}
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {reviewNotes.map((note) => (
          <div key={note.title} className="rounded-lg border border-foreground/20 p-4">
            <div className="mb-2 flex items-center gap-2 text-primary/80">
              <UserRound className="h-4 w-4" />
              <h3 className="font-semibold">{note.title}</h3>
            </div>
            <p className="text-sm text-primary/70">{note.text}</p>
          </div>
        ))}
      </section>

      {summary && (
        <section className="mt-6 rounded-lg border border-foreground/20 p-4">
          <div className="mb-2 flex items-center gap-2 text-primary/80">
            <Star className="h-4 w-4" />
            <h2 className="font-semibold">Travel Context</h2>
          </div>
          <p className="text-sm leading-6 text-primary/70">{summary}</p>
        </section>
      )}

      <section className="map-location mt-8">
        <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-2xl font-bold text-primary/80">Map Location</h2>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => openOsm()} variant="outline" disabled={!hasValidLocation}>
              <Navigation className="mr-2 h-4 w-4" />
              Open in OpenStreetMap
            </Button>
            {selectedPlace && (
              <Button onClick={openDirections} variant="outline">
                <Route className="mr-2 h-4 w-4" />
                Directions
              </Button>
            )}
          </div>
        </div>
        {hasValidLocation ? (
          <iframe
            title={`${name} OpenStreetMap location`}
            src={getOpenStreetMapEmbedUrl(resolvedLocation.lat, resolvedLocation.lng)}
            className="hotel-map h-[420px] w-full rounded-lg border border-foreground/20"
            loading="eager"
          />
        ) : (
          <div className="hotel-map flex h-[420px] items-center justify-center rounded-lg border border-foreground/20 text-primary/70">
            Resolving map location...
          </div>
        )}
      </section>

      <section className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="nearby-places mb-5 text-center text-3xl font-bold bg-gradient-to-b from-primary/90 to-primary/60 bg-clip-text text-transparent">
            Nearby Places
          </h2>

          {isLoadingNearby ? (
            <div className="flex items-center justify-center py-10 text-primary/70">
              <Loader2 className="mr-2 h-6 w-6 animate-spin" />
              Loading nearby places...
            </div>
          ) : nearbyPlaces.length === 0 ? (
            <p className="text-center text-primary/70">No nearby places found.</p>
          ) : (
            <div className="places-list grid grid-cols-1 gap-4 md:grid-cols-2">
              {nearbyPlaces.map((place, index) => (
                <button
                  key={place.id}
                  onClick={() => setSelectedPlace(place)}
                  className={cn(
                    "group overflow-hidden rounded-lg border text-left shadow-sm transition hover:-translate-y-1",
                    selectedPlace?.id === place.id
                      ? "border-blue-500"
                      : "border-foreground/20"
                  )}
                >
                  <div
                    className="h-44 bg-muted bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${
                        imagesMap.get(place.id) ||
                        "/images/main_img_placeholder.jpg"
                      })`,
                    }}
                  />
                  <div className="space-y-2 p-4">
                    <p className="text-sm text-primary/60">#{index + 1}</p>
                    <h3 className="line-clamp-2 text-lg font-bold text-primary/90">
                      {place.name}
                    </h3>
                    <p className="line-clamp-2 text-sm text-primary/70">
                      {place.address || "OpenStreetMap location"}
                    </p>
                    <span className="inline-flex items-center text-sm text-blue-500">
                      <MapPin className="mr-1 h-4 w-4" />
                      Select for routes
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="rounded-lg border border-foreground/20 p-4">
          <div className="mb-4 flex items-center gap-2 text-primary/80">
            <CloudSun className="h-5 w-5" />
            <h2 className="text-xl font-bold">Weather & Route Modes</h2>
          </div>

          <div className="mb-4 rounded-md bg-foreground/10 p-3 text-sm text-primary/80">
            {weatherText}
          </div>

          {selectedPlace ? (
            <>
              <p className="mb-3 text-sm text-primary/70">
                Route from {name} to <strong>{selectedPlace.name}</strong>
              </p>

              {isLoadingRoutes ? (
                <div className="flex items-center py-6 text-primary/70">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Calculating routes...
                </div>
              ) : routes.length > 0 ? (
                <div className="space-y-3">
                  {routes.map((route) => (
                    <div
                      key={route.id}
                      className="rounded-md border border-foreground/20 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-primary/90">
                          {modeIcons[route.id]}
                          {route.label}
                        </div>
                        <span className="text-sm text-primary/70">
                          {route.estimatedCost}
                        </span>
                      </div>
                      <div className="text-sm text-primary/70">
                        {route.durationMin} min · {route.distanceKm.toFixed(1)} km
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-primary/70">
                  Route data is unavailable for this destination.
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-primary/70">
              Select one nearby place to see route modes.
            </p>
          )}
        </aside>
      </section>
    </div>
  );
};

export default HotelDetails;
