import { Button } from '@/components/ui/button';
import { db } from '@/Service/Firebase';
import { doc, getDoc } from 'firebase/firestore';
import React, { useContext, useEffect, useState } from 'react'
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom'
import Locationinfo from '../Elements/Locationinfo';
import Hotels from '../Elements/Hotels';
import { LogInContext } from '@/Context/LogInContext/Login';
import Places from '../Elements/Places';
import { getOpenStreetMapEmbedUrl, searchNominatim } from '@/Service/FreeMapApi';
import { Map as MapIcon, MapPin, Navigation, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { AiOutlineLoading3Quarters } from 'react-icons/ai';

function Mytrips() {
  const { tripId } = useParams();
  const { trip, setTrip} = useContext(LogInContext);
  const [startPoint, setStartPoint] = useState(null);
  const [startQuery, setStartQuery] = useState("");
  const [locationResults, setLocationResults] = useState([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [isLoadingTrip, setIsLoadingTrip] = useState(true);

  const getTripData = async () => {
    try {
      setIsLoadingTrip(true);
      const docRef = doc(db, 'Trips', tripId);
      const docSnap = await getDoc(docRef);

      if(docSnap.exists()){
        setTrip(docSnap.data());
      } else {
        toast.error('No Such Trip');
      }
    } catch (err) {
      console.error("Error fetching trip:", err);
      toast.error('Failed to load trip');
    } finally {
      setIsLoadingTrip(false);
    }
  };

  useEffect(()=>{
    tripId && getTripData();
  }, [tripId]);

  useEffect(() => {
    const query = startQuery.trim();
    if (query.length < 3) {
      setLocationResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      try {
        setIsSearchingLocation(true);
        const results = await searchNominatim(query, 5);
        setLocationResults(results);
      } catch (error) {
        console.error("Location search error:", error);
      } finally {
        setIsSearchingLocation(false);
      }
    }, 350);

    return () => clearTimeout(timeoutId);
  }, [startQuery]);

  if (isLoadingTrip) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <AiOutlineLoading3Quarters className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-medium">Loading your journey...</p>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-muted-foreground">Trip not found</h2>
        <Button className="mt-4" onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className='py-2 max-w-7xl mx-auto px-4'>
      <Locationinfo/>

      <div className="my-10 p-6 bg-primary/5 rounded-3xl border border-primary/10 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Navigation className="h-6 w-6 text-blue-500" />
              Where are you starting from?
            </h2>
            <p className="text-muted-foreground">Set your current location to see routes to your destinations.</p>
          </div>
          
          <div className="relative w-full md:w-96">
            <div className="relative">
              <Input
                className="pl-10 h-12 rounded-full border-primary/20 focus:ring-primary"
                placeholder="Search starting city..."
                value={startQuery}
                onChange={(e) => setStartQuery(e.target.value)}
              />
              <Search className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
              {startQuery && (
                <button 
                  onClick={() => {setStartQuery(""); setStartPoint(null);}}
                  className="absolute right-3 top-3.5"
                >
                  <X className="h-5 w-5 text-muted-foreground hover:text-primary" />
                </button>
              )}
            </div>

            {(locationResults.length > 0 || isSearchingLocation) && (
              <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border bg-background shadow-2xl">
                {isSearchingLocation ? (
                  <div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
                    <AiOutlineLoading3Quarters className="animate-spin" />
                    Searching...
                  </div>
                ) : (
                  locationResults.map((result) => (
                    <button
                      key={result.place_id}
                      className="flex items-center gap-3 w-full px-4 py-3 text-left text-sm hover:bg-primary/5 transition-colors border-b last:border-0"
                      onClick={() => {
                        setStartPoint({
                          lat: Number(result.lat),
                          lng: Number(result.lon),
                          name: result.display_name
                        });
                        setStartQuery(result.display_name);
                        setLocationResults([]);
                      }}
                    >
                      <MapPin className="h-4 w-4 text-primary/60" />
                      <span className="truncate">{result.display_name}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
        
        {startPoint && (
          <div className="mt-4 flex items-center gap-2 text-sm font-medium text-blue-600 bg-blue-50 w-fit px-3 py-1 rounded-full border border-blue-100">
            <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
            Routes will be calculated from: {startPoint.name.split(',')[0]}
          </div>
        )}
      </div>

      <Hotels startPoint={startPoint} />
      <Places startPoint={startPoint} />
    </div>
  )
}

export default Mytrips