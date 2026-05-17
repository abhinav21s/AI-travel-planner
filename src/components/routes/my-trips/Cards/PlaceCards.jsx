import React, { useContext, useEffect, useState, useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Link } from "react-router-dom";
import { LogInContext } from "@/Context/LogInContext/Login";
import { useCache } from "@/Context/Cache/CacheContext";
import { getPlaceCoordinates, getWikimediaImage } from "@/Service/FreeMapApi";
import MapRouteView from "./MapRouteView";
import { Clock, IndianRupee, MapPin, Star } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

function PlaceCards({ place, startPoint }) {
  const { trip } = useContext(LogInContext);
  const city = trip?.tripData?.location;

  const [Url, setUrl] = useState(place?.image_url || "/images/main_img_placeholder.jpg");
  const [address, setAddress] = useState(place?.address || "");
  const [rating, setRating] = useState(place?.rating || "N/A");
  const [latitude, setLatitude] = useState(place?.geo_location?.latitude || 0);
  const [longitude, setLongitude] = useState(place?.geo_location?.longitude || 0);

  const [currentPlace, setCurrentPlace] = useState(null);
  const fetchedRef = useRef(false);

  const { setSelectedPlace } = useCache();

  const getPlaceInfo = async () => {
    if (!place?.name || !city || fetchedRef.current) return;

    try {
      // If coordinates are missing, resolve them
      let coords = { lat: place?.geo_location?.latitude || 0, lng: place?.geo_location?.longitude || 0, address: place.address || "" };
      if (coords.lat === 0 || coords.lng === 0) {
        const resolved = await getPlaceCoordinates(place.name, city);
        if (resolved) {
          coords = resolved;
          setLatitude(resolved.lat);
          setLongitude(resolved.lng);
          if (!address) setAddress(resolved.address);
        }
      } else {
        setLatitude(coords.lat);
        setLongitude(coords.lng);
      }

      // If image is missing or placeholder, resolve it
      let imageUrl = place?.image_url;
      if (!imageUrl || imageUrl.includes("placeholder") || imageUrl.includes("logo")) {
        const wikimediaImage = await getWikimediaImage(`${place.name} ${city || ""}`);
        if (wikimediaImage) {
          imageUrl = wikimediaImage;
          setUrl(imageUrl);
        }
      }

      let info = {
        id: place.name,
        lat: coords.lat,
        lng: coords.lng,
        name: place.name,
        city: city,
        address: coords.address || place.address,
        rating: place.rating || "N/A",
        image_url: imageUrl,
      };

      setCurrentPlace(info);
      fetchedRef.current = true;
    } catch (err) {
      console.log("Error fetching place details:", err);
    }
  };


  useEffect(() => {
    if (trip && place) getPlaceInfo();
  }, [trip, place, city]);

  const handleSelectPlace = () => {
    let combinedHotel = { ...place, ...currentPlace };
    setSelectedPlace(combinedHotel);
  };

  return (
    <Card className="border-foreground/10 p-2 h-full flex flex-col gap-2 hover:shadow-lg transition-all duration-300 bg-background/50 backdrop-blur-sm">
      <Link
        to={`/details-for-place/${latitude || 0}/${longitude || 0}`}
        onClick={handleSelectPlace}
        className="block group flex-1"
      >
        <div className="img h-56 rounded-lg overflow-hidden relative">
          <img
            src={Url || "/logo.png"}
            onError={(event) => {
              event.currentTarget.src = "/images/main_img_placeholder.jpg";
            }}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
            alt={place.name}
          />
          {rating !== "N/A" && (
            <div className="absolute top-2 right-2 bg-background/90 backdrop-blur-sm px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 shadow-sm">
              <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
              {rating}
            </div>
          )}
        </div>
        <div className="text-content space-y-1 mt-2 px-1">
          <CardHeader className="p-0">
            <CardTitle className="text-lg font-bold line-clamp-1 group-hover:text-primary transition-colors">
              {place.name}
            </CardTitle>
            <CardDescription className="line-clamp-2 text-xs text-muted-foreground italic">
              {place.details || place.description}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 pt-1 space-y-1">
            <div className="flex items-center gap-2 text-[11px] text-primary/70">
              <Clock className="h-3.5 w-3.5 text-blue-500" />
              <span>{place.timings || "Timing not listed"}</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-primary/70">
              <IndianRupee className="h-3.5 w-3.5 text-green-600" />
              <span className="font-medium">{place.pricing || "Price not listed"}</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-primary/70">
              <MapPin className="h-3.5 w-3.5 text-red-500 shrink-0" />
              <span className="line-clamp-1">{address ? address : place.address}</span>
            </div>
          </CardContent>
        </div>
      </Link>

      <div className="mt-auto px-1 pb-1">
        <MapRouteView 
          destination={{ latitude, longitude }} 
          destinationName={place.name} 
          startPoint={startPoint}
        />
      </div>
    </Card>
  );
}

export default PlaceCards;
