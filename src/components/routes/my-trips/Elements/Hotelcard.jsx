import React, { useContext } from "react";
import { LogInContext } from "@/Context/LogInContext/Login";
import HotelCards from "../Cards/HotelCards";
import { useRefContext } from "@/Context/RefContext/RefContext";

function Hotelcard({ startPoint }) {
  const { trip } = useContext(LogInContext);
  const hotels =
    trip?.tripData?.hotels?.length > 0
      ? trip.tripData.hotels
      : trip?.tripData?.itinerary?.flatMap((day) => day.hotels || []) || [];

  const { holetsRef } = useRefContext();

  return (
    <div ref={holetsRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 px-2">
      {hotels?.map((hotel, idx) => {
        return (
          <HotelCards key={idx} className="hotel-card" hotel={hotel} startPoint={startPoint} />
        );
      })}
    </div>
  );
}

export default Hotelcard;
