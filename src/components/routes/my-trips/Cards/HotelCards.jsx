import React, { useContext, useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { LogInContext } from "@/Context/LogInContext/Login";

import { useCache } from "@/Context/Cache/CacheContext";
import { getPlaceCoordinates, getWikimediaImage } from "@/Service/FreeMapApi";
import MapRouteView from "./MapRouteView";
import { Star, IndianRupee, Clock, MapPin } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

function HotelCards({ hotel, startPoint }) {
  const { setSelectedHotel } = useCache();

  const [Url, setUrl] = useState(hotel?.image_url || "/images/main_img_placeholder.jpg");
  const [address, setAddress] = useState(hotel?.address || "");
  const [rating, setRating] = useState(hotel?.rating || "N/A");
  const [latitude, setLatitude] = useState(hotel?.geo_location?.latitude || 0);
  const [longitude, setLongitude] = useState(hotel?.geo_location?.longitude || 0);

  const [currentHotel, setCurrentHotel] = useState(null);
  const fetchedRef = useRef(false);

  const { trip } = useContext(LogInContext);
  const city = trip?.tripData?.location;
  const hotelPrice = hotel.price || hotel.price_range || hotel.estimated_price || "Price not listed";
  const hotelTiming =
    hotel.timings ||
    hotel.check_in_out ||
    [hotel.check_in, hotel.check_out].filter(Boolean).join(" / ") ||
    "Check-in/out varies by hotel";

  const getPlaceInfo = async () => {
    if (!hotel?.name || !city || fetchedRef.current) return;

    try {
      // If coordinates are missing, resolve them
      let coords = { lat: hotel?.geo_location?.latitude || 0, lng: hotel?.geo_location?.longitude || 0, address: hotel.address || "" };
      if (coords.lat === 0 || coords.lng === 0) {
        const resolved = await getPlaceCoordinates(hotel.name, city);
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
      let imageUrl = hotel?.image_url;
      if (!imageUrl || imageUrl.includes("placeholder") || imageUrl.includes("logo")) {
        const wikimediaImage = await getWikimediaImage(`${hotel.name} ${city || ""}`);
        if (wikimediaImage) {
          imageUrl = wikimediaImage;
          setUrl(imageUrl);
        }
      }

      let info = {
        id: hotel.name,
        lat: coords.lat,
        lng: coords.lng,
        name: hotel.name,
        city: city,
        address: coords.address || hotel.address,
        rating: hotel.rating || "N/A",
        price: hotelPrice,
        timings: hotelTiming,
        image_url: imageUrl,
      };

      setCurrentHotel(info);
      fetchedRef.current = true;
    } catch (err) {
      console.log("Error fetching place details:", err);
    }
  };

  useEffect(() => {
    if (trip && hotel) getPlaceInfo();
  }, [trip, hotel, city]);

  const handleSelectHotel = () => {
    let combinedHotel = { ...hotel, ...currentHotel };
    setSelectedHotel(combinedHotel);
  };

  return (
    <Card className="border-foreground/10 p-2 h-full flex flex-col gap-2 hover:shadow-lg transition-all duration-300 bg-background/50 backdrop-blur-sm">
      <Link
        to={`/details-for-hotel/${latitude || 0}/${longitude || 0}`}
        onClick={handleSelectHotel}
        className="block group flex-1"
      >
        <div className="img h-48 rounded-lg overflow-hidden relative">
          <img
            src={Url || "/logo.png"}
            onError={(event) => {
              event.currentTarget.src = "/images/main_img_placeholder.jpg";
            }}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
            alt={hotel.name}
          />
          <div className="absolute top-2 right-2 bg-background/90 backdrop-blur-sm px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 shadow-sm">
            <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
            {rating}
          </div>
        </div>
        <div className="text-content space-y-1 mt-2 px-1">
          <CardHeader className="p-0">
            <CardTitle className="text-lg font-bold line-clamp-1 group-hover:text-primary transition-colors">
              {hotel.name}
            </CardTitle>
            <CardDescription className="line-clamp-2 text-xs text-muted-foreground italic">
              {hotel.description || "Hotel details are included in your itinerary."}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 pt-1 space-y-1">
            <div className="flex items-center gap-2 text-[11px] text-primary/70">
              <IndianRupee className="h-3.5 w-3.5 text-green-600" />
              <span className="font-medium">{hotelPrice}</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-primary/70">
              <Clock className="h-3.5 w-3.5 text-blue-500" />
              <span>{hotelTiming}</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-primary/70">
              <MapPin className="h-3.5 w-3.5 text-red-500 shrink-0" />
              <span className="line-clamp-1">{address ? address : hotel.address}</span>
            </div>
          </CardContent>
        </div>
      </Link>
      
      <div className="mt-auto px-1 pb-1">
        <MapRouteView 
          destination={{ latitude, longitude }} 
          destinationName={hotel.name} 
          startPoint={startPoint}
        />
      </div>
    </Card>
  );
}

export default HotelCards;
