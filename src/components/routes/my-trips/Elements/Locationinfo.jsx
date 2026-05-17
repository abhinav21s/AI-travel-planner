import { LogInContext } from "@/Context/LogInContext/Login";
import React, { useContext, useEffect, useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { useRefContext } from "@/Context/RefContext/RefContext";
import { useCache } from "@/Context/Cache/CacheContext";
import { getWikimediaImage, getWeather } from "@/Service/FreeMapApi";
import { CloudSun, Info, MapPin, Wallet, Users, Calendar } from "lucide-react";

function Locationinfo() {
  const { trip } = useContext(LogInContext);
  const { locationInfoRef } = useRefContext();

  const [allImages, setAllImages] = useState([]);
  const [weather, setWeather] = useState(null);

  const city = trip?.tripData?.location;
  const tripSummary = trip?.tripData?.trip_summary;

  const getCityInfo = async () => {
    if (!city) return;

    // Fetch weather
    const weatherData = await getWeather(city);
    setWeather(weatherData);

    const tripImages = [
      ...(trip?.tripData?.hotels || []).map((hotel) => ({
        name: hotel.name,
        url: hotel.image_url,
      })),
      ...(trip?.tripData?.itinerary || []).flatMap((day) =>
        (day.places || []).map((place) => ({
          name: place.name,
          url: place.image_url,
        }))
      ),
    ].filter((item) => item.url && !item.url.includes("placeholder"));

    const cityImage = await getWikimediaImage(city);
    
    let images = [
      ...(cityImage ? [{ name: city, url: cityImage }] : []),
      ...tripImages,
    ];

    // If still few images, try to fetch some more for the city/places
    if (images.length < 5) {
        const placeNames = (trip?.tripData?.itinerary?.[0]?.places || []).slice(0, 3).map(p => p.name);
        for (const name of placeNames) {
            const img = await getWikimediaImage(`${name} ${city}`);
            if (img) images.push({ name, url: img });
        }
    }

    setAllImages(
      images.length > 0
        ? images.slice(0, 10)
        : [{ name: city, url: "/images/main_img_placeholder.jpg" }]
    );
  };

  useEffect(() => {
    if (trip) getCityInfo();
  }, [trip]);

  function getCheckinAndCheckout_MMDDYYYY(daysToStay) {
    daysToStay = parseInt(daysToStay, 10);

    const today = new Date();
    const checkoutDate = new Date(today.getTime());
    checkoutDate.setDate(today.getDate() + daysToStay);

    const formatToMMDDYYYY = (date) => {
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const dd = String(date.getDate()).padStart(2, "0");
      const yyyy = date.getFullYear();
      return `${mm}${dd}${yyyy}`;
    };

    const checkin = formatToMMDDYYYY(today);
    const checkout = formatToMMDDYYYY(checkoutDate);

    return { checkin, checkout };
  }

  function getAdultsAndChildren(peopleString) {
    switch (peopleString) {
      case "1 Person":
        return { adults: 1, children: 0, rooms: 1 };

      case "2 People":
        return { adults: 2, children: 0, rooms: 1 };

      case "3 to 5 People":
        return { adults: 2, children: 2, rooms: 1 };

      case "5 to 10 People":
        return { adults: 8, children: 0, rooms: 2 };

      default:
        return { adults: 2, children: 0, rooms: 1 };
    }
  }

  const {
    setCheckInDate,
    setCheckOutDate,
    setAdults,
    setChildrenCount,
    setRooms,
  } = useCache();

  useEffect(() => {
    const { checkin, checkout } = getCheckinAndCheckout_MMDDYYYY(
      trip?.userSelection?.noOfDays
    );
    const { adults, children, rooms } = getAdultsAndChildren(
      trip?.userSelection?.People
    );
    setCheckInDate(checkin);
    setCheckOutDate(checkout);
    setAdults(adults);
    setChildrenCount(children);
    setRooms(rooms);
  }, [trip]);

  return (
    <div ref={locationInfoRef} className="my-1 md:my-5">
      <div className="location text text-center mb-10">
        <h2 className="text-3xl md:text-5xl font-bold mb-2">
          <span className="bg-gradient-to-b from-blue-400 to-blue-700 bg-clip-text text-transparent">
            {city}
          </span>
        </h2>
        
        {weather && (
          <div className="flex items-center justify-center gap-2 mb-4 text-primary/70">
            <CloudSun className="h-5 w-5 text-blue-500" />
            <span className="font-semibold">{weather.tempC}°C</span>
            <span className="opacity-80">|</span>
            <span>{weather.condition}</span>
          </div>
        )}
      </div>

      {tripSummary && (
        <Card className="mb-10 border-foreground/10 bg-foreground/5 shadow-none">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Info className="h-6 w-6 text-blue-500 mt-1 shrink-0" />
              <div>
                <h3 className="text-lg font-bold mb-1 text-primary/90">Travel Context</h3>
                <p className="text-md text-primary/80 leading-relaxed italic">
                  "{tripSummary}"
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="carousel img opacity-90 mx-auto text-center text-lg font-medium tracking-tight text-primary/80 md:text-lg mb-4">
        Take a sneak peek at what's ahead!
      </div>
      
      <Carousel className="carousel w-full mb-8">
        <CarouselContent>
          {allImages?.map((imgs, index) => (
            <CarouselItem key={index}>
              <div className="p-1 h-full w-full">
                <Card>
                  <CardContent className="flex max-h-[60vh] rounded-lg overflow-hidden h-full w-full items-center justify-center p-1">
                    <img
                      src={imgs.url || "/images/main_img_placeholder.jpg"}
                      onError={(event) => {
                        event.currentTarget.src =
                          "/images/main_img_placeholder.jpg";
                      }}
                      className="rounded-lg cursor-pointer w-full object-cover"
                      alt={imgs.name}
                    />
                  </CardContent>
                </Card>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="hidden md:flex" />
        <CarouselNext className="hidden md:flex" />
      </Carousel>

      <div className="location-info flex flex-wrap items-center justify-center py-2 gap-3 mt-4">
        <div className="flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-full text-sm font-semibold text-primary">
          <Wallet className="h-4 w-4 text-green-600" />
          <span>{trip?.userSelection?.Budget}</span>
        </div>
        <div className="flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-full text-sm font-semibold text-primary">
          <Users className="h-4 w-4 text-purple-600" />
          <span>{trip?.userSelection?.People}</span>
        </div>
        <div className="flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-full text-sm font-semibold text-primary">
          <Calendar className="h-4 w-4 text-orange-600" />
          <span>{trip?.userSelection?.noOfDays} Days</span>
        </div>
      </div>
    </div>
  );
}

export default Locationinfo;
