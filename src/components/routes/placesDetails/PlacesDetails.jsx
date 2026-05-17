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
  Footprints,
  Loader2,
  MapPin,
  Navigation,
  Route,
  Star,
  UserRound,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const modeIcons = {
  driving: <Car className="h-5 w-5" />,
  walking: <Footprints className="h-5 w-5" />,
  cycling: <Bike className="h-5 w-5" />,
};

const PlacesDetails = ({ PlaceDetailsPageRef }) => {
  const { selectedPlace } = useCache();
  const { lat, lng } = useParams();
  const navigate = useNavigate();

  const initialLatitude = Number(lat);
  const initialLongitude = Number(lng);

  const [resolvedLocation, setResolvedLocation] = useState({
    lat: Number.isFinite(initialLatitude) ? initialLatitude : 0,
    lng: Number.isFinite(initialLongitude) ? initialLongitude : 0,
  });
  const [weather, setWeather] = useState(null);
  const [nearbyHotels, setNearbyHotels] = useState([]);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [summary, setSummary] = useState("");
  const [imagesMap, setImagesMap] = useState(new Map());
  const [isLoadingNearby, setIsLoadingNearby] = useState(true);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);

  const name = selectedPlace?.name || "Selected place";
  const address = selectedPlace?.address;
  const rating = selectedPlace?.rating || "N/A";
  const description = selectedPlace?.description || selectedPlace?.details;
  const pricing = selectedPlace?.pricing || selectedPlace?.price || "Price not listed";
  const timings = selectedPlace?.timings || "Timing not listed";

  const placeLocation = useMemo(
    () => ({ lat: resolvedLocation.lat, lng: resolvedLocation.lng }),
    [resolvedLocation.lat, resolvedLocation.lng]
  );

  const hasValidLocation = Boolean(resolvedLocation.lat && resolvedLocation.lng);

  useEffect(() => {
    const resolveMissingLocation = async () => {
      if (hasValidLocation || !selectedPlace?.name) return;

      const coords = await getPlaceCoordinates(
        selectedPlace.name,
        selectedPlace.city || selectedPlace.address || ""
      );

      if (coords?.lat && coords?.lng) {
        setResolvedLocation({ lat: coords.lat, lng: coords.lng });
      }
    };

    resolveMissingLocation();
  }, [hasValidLocation, selectedPlace]);

  useEffect(() => {
    const fetchWeather = async () => {
      if (!hasValidLocation || !import.meta.env.VITE_OPENWEATHER_API_KEY) return;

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
    getWikimediaSummary(`${name} ${selectedPlace?.city || ""}`).then((text) => {
      setSummary(text || "");
    });
  }, [name, selectedPlace?.city]);

  useEffect(() => {
    const fetchNearby = async () => {
      setIsLoadingNearby(true);
      let hotels = await getNearbyOpenStreetMapPlaces(
        resolvedLocation.lat,
        resolvedLocation.lng,
        "hotel",
        12000
      );

      if (hotels.length < 3) {
        const fallbackResults = await searchNominatim(
          `hotels near ${selectedPlace?.city || address || name}`,
          6
        );
        const fallbackHotels = fallbackResults.map((result) => ({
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
        hotels = [...hotels, ...fallbackHotels];
      }

      const firstHotels = hotels.slice(0, 9);
      setNearbyHotels(firstHotels);
      setSelectedHotel(firstHotels[0] || null);
      setIsLoadingNearby(false);
    };

    if (hasValidLocation) fetchNearby();
  }, [hasValidLocation, resolvedLocation.lat, resolvedLocation.lng, selectedPlace?.city, address, name]);

  useEffect(() => {
    nearbyHotels.forEach((hotel) => {
      if (!imagesMap.has(hotel.id)) {
        getWikimediaImage(hotel.name).then((imageUrl) => {
          setImagesMap((prev) =>
            new Map(prev).set(hotel.id, imageUrl || "/images/main_img_placeholder.jpg")
          );
        });
      }
    });
  }, [nearbyHotels, imagesMap]);

  useEffect(() => {
    const fetchRoutes = async () => {
      if (!selectedHotel) {
        setRoutes([]);
        return;
      }

      setIsLoadingRoutes(true);
      const modeRoutes = await getRouteModes(placeLocation, {
        lat: selectedHotel.location.latitude,
        lng: selectedHotel.location.longitude,
      });
      setRoutes(modeRoutes);
      setIsLoadingRoutes(false);
    };

    fetchRoutes();
  }, [placeLocation, selectedHotel]);

  const weatherText = weather
    ? `${Math.round(weather.main?.temp)}°C, ${weather.weather?.[0]?.description}`
    : "Weather unavailable";

  const openOsm = (itemLat = resolvedLocation.lat, itemLng = resolvedLocation.lng) => {
    window.open(getOpenStreetMapUrl(itemLat, itemLng), "_blank");
  };

  const openDirections = () => {
    if (!selectedHotel) return;
    window.open(
      getOpenStreetMapDirectionsUrl(
        resolvedLocation.lat,
        resolvedLocation.lng,
        selectedHotel.location.latitude,
        selectedHotel.location.longitude
      ),
      "_blank"
    );
  };

  const reviewNotes = [
    {
      title: "Visitor Context",
      text: description || `${name} is included in your generated itinerary.`,
    },
    {
      title: "Weather",
      text: `Current weather around this place is ${weatherText}.`,
    },
    {
      title: "Access",
      text: routes[0]
        ? `Nearest selected hotel is about ${routes[0].durationMin} minutes away by ${routes[0].label.toLowerCase()}.`
        : "Select a nearby hotel to compare travel modes.",
    },
  ];

  return (
    <div ref={PlaceDetailsPageRef} className="py-6">
      <Button variant="outline" onClick={() => navigate(-1)} className="mb-5">
        Back
      </Button>

      <section className="place-details space-y-3 text-center">
        <h1 className="text-3xl md:text-5xl font-black bg-gradient-to-b from-blue-400 to-blue-700 bg-clip-text text-transparent">
          {name}
        </h1>
        {description && (
          <p className="mx-auto max-w-3xl text-primary/80">{description}</p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-primary/80">
          <span className="rounded-md bg-foreground/10 px-3 py-1">Rating: {rating}</span>
          <span className="rounded-md bg-foreground/10 px-3 py-1">Price: {pricing}</span>
          <span className="rounded-md bg-foreground/10 px-3 py-1">Timing: {timings}</span>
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

      <section className="map-location-place mt-8">
        <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-2xl font-bold text-primary/80">Map Location</h2>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => openOsm()} variant="outline" disabled={!hasValidLocation}>
              <Navigation className="mr-2 h-4 w-4" />
              Open in OpenStreetMap
            </Button>
            {selectedHotel && (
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
            className="place-map h-[420px] w-full rounded-lg border border-foreground/20"
            loading="eager"
          />
        ) : (
          <div className="place-map flex h-[420px] items-center justify-center rounded-lg border border-foreground/20 text-primary/70">
            Resolving map location...
          </div>
        )}
      </section>

      <section className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="nearby-locations mb-5 text-center text-3xl font-bold bg-gradient-to-b from-primary/90 to-primary/60 bg-clip-text text-transparent">
            Nearby Hotels
          </h2>

          {isLoadingNearby ? (
            <div className="flex items-center justify-center py-10 text-primary/70">
              <Loader2 className="mr-2 h-6 w-6 animate-spin" />
              Loading nearby hotels...
            </div>
          ) : nearbyHotels.length === 0 ? (
            <p className="text-center text-primary/70">No nearby hotels found.</p>
          ) : (
            <div className="location-list grid grid-cols-1 gap-4 md:grid-cols-2">
              {nearbyHotels.map((hotel, index) => (
                <button
                  key={hotel.id}
                  onClick={() => setSelectedHotel(hotel)}
                  className={cn(
                    "group overflow-hidden rounded-lg border text-left shadow-sm transition hover:-translate-y-1",
                    selectedHotel?.id === hotel.id
                      ? "border-blue-500"
                      : "border-foreground/20"
                  )}
                >
                  <div
                    className="h-44 bg-muted bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${
                        imagesMap.get(hotel.id) ||
                        "/images/main_img_placeholder.jpg"
                      })`,
                    }}
                  />
                  <div className="space-y-2 p-4">
                    <p className="text-sm text-primary/60">#{index + 1}</p>
                    <h3 className="line-clamp-2 text-lg font-bold text-primary/90">
                      {hotel.name}
                    </h3>
                    <p className="line-clamp-2 text-sm text-primary/70">
                      {hotel.address || "OpenStreetMap location"}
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

          {selectedHotel ? (
            <>
              <p className="mb-3 text-sm text-primary/70">
                Route from {name} to <strong>{selectedHotel.name}</strong>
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
              Select one nearby hotel to see route modes.
            </p>
          )}
        </aside>
      </section>
    </div>
  );
};

export default PlacesDetails;
