import React, { useContext } from "react";
import { LogInContext } from "@/Context/LogInContext/Login";
import PlaceCards from "../Cards/PlaceCards";
import { useRefContext } from "@/Context/RefContext/RefContext";

function Placescard({ startPoint }) {
  const { trip } = useContext(LogInContext);
  const itinerary = trip?.tripData?.itinerary;

  const { placesRef } = useRefContext();

  return (
    <>
      {itinerary?.map((day, dayIdx) => {
        return (
          <div ref={placesRef} key={dayIdx} className="main-container mt-10 sm:mt-20">
            <div className="places-heading text-center mb-12">
              <h3 className="text-3xl md:text-5xl font-black bg-gradient-to-b from-blue-400 to-blue-700 bg-clip-text text-center text-transparent mb-2">
                Day {day.day}
              </h3>
              <h4 className="text-xl md:text-2xl text-center text-primary/70 font-medium">
                {day.title}
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 px-2">
              {day.places.map((place, placeIdx) => {
                return (
                  <PlaceCards key={placeIdx} className="place-card h-full" place={place} startPoint={startPoint} />
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

export default Placescard;
