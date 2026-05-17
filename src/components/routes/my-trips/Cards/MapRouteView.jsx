import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { 
  Map as MapIcon, 
  Navigation, 
  Car, 
  Footprints, 
  Bike, 
  Info,
  ExternalLink,
  ChevronRight
} from "lucide-react";
import { 
  getRouteModes, 
  getOpenStreetMapDirectionsUrl
} from "@/Service/FreeMapApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import polyline from '@mapbox/polyline';

function MapRouteView({ destination, destinationName, startPoint }) {
  const [isOpen, setIsOpen] = useState(false);
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [loading, setLoading] = useState(false);
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef = useRef({});

  useEffect(() => {
    if (isOpen && startPoint && destination?.latitude && destination?.longitude) {
      calculateRoutes();
    }
  }, [isOpen, startPoint?.lat, startPoint?.lng, destination?.latitude, destination?.longitude]);

  useEffect(() => {
    let timeoutId;
    if (isOpen) {
      // Small delay to ensure DialogContent is in DOM before loading Leaflet/Init
      timeoutId = setTimeout(() => {
        loadLeaflet();
      }, 100);
    }
    return () => {
      clearTimeout(timeoutId);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!loading && isOpen && window.L && mapRef.current && !mapInstanceRef.current) {
      initMap();
    }
  }, [loading, isOpen, window.L]);

  const loadLeaflet = () => {
    if (window.L) {
      if (!loading && mapRef.current && !mapInstanceRef.current) initMap();
      return;
    }

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => {
        if (!loading && mapRef.current) initMap();
      };
      document.head.appendChild(script);
    }
  };

  const initMap = () => {
    if (!mapRef.current || mapInstanceRef.current || !window.L) return;

    const L = window.L;
    try {
      const map = L.map(mapRef.current).setView([destination.latitude, destination.longitude], 13);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      L.marker([destination.latitude, destination.longitude])
        .addTo(map)
        .bindPopup(destinationName);

      if (startPoint) {
        L.marker([startPoint.lat, startPoint.lng])
          .addTo(map)
          .bindPopup("Start Point");
      }

      mapInstanceRef.current = map;
      if (routes.length > 0) drawRoutesOnMap();
    } catch (e) {
      console.error("Map init error:", e);
    }
  };

  const calculateRoutes = async () => {
    setLoading(true);
    try {
      const routeData = await getRouteModes(
        { lat: startPoint.lat, lng: startPoint.lng },
        { lat: destination.latitude, lng: destination.longitude }
      );
      setRoutes(routeData || []);
      if (routeData?.length > 0) {
        setSelectedRouteId(routeData[0].id);
      }
    } catch (error) {
      console.error("Routing error:", error);
      setRoutes([]);
    } finally {
      setLoading(false);
    }
  };

  const drawRoutesOnMap = () => {
    const L = window.L;
    const map = mapInstanceRef.current;
    if (!L || !map || routes.length === 0) return;

    // Clear existing layers
    Object.values(layersRef.current).forEach(layer => map.removeLayer(layer));
    layersRef.current = {};

    const bounds = L.latLngBounds([]);

    routes.forEach((route, index) => {
      if (!route.geometry) return;
      
      const points = polyline.decode(route.geometry);
      const latLngs = points.map(p => [p[0], p[1]]);
      
      const isSelected = route.id === selectedRouteId;
      // Blue for driving, red for others (walking/cycling) as requested
      const color = route.id.includes('driving') ? '#3b82f6' : '#ef4444';
      
      const line = L.polyline(latLngs, {
        color: isSelected ? color : '#94a3b8',
        weight: isSelected ? 5 : 3,
        opacity: isSelected ? 0.6 : 0.3,
        lineJoin: 'round'
      }).addTo(map);

      layersRef.current[route.id] = line;
      
      if (isSelected) {
        line.bringToFront();
        latLngs.forEach(ll => bounds.extend(ll));
      }
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  };

  useEffect(() => {
    if (mapInstanceRef.current && routes.length > 0) {
      drawRoutesOnMap();
    }
  }, [selectedRouteId, routes]);

  const getDirectionsUrl = () => {
    if (startPoint) {
      return getOpenStreetMapDirectionsUrl(startPoint.lat, startPoint.lng, destination.latitude, destination.longitude);
    }
    return `https://www.openstreetmap.org/?mlat=${destination.latitude}&mlon=${destination.longitude}#map=15/${destination.latitude}/${destination.longitude}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm"
          className="w-full mt-1 gap-2 h-8 text-[11px] rounded-lg border-primary/20 hover:bg-primary/5 transition-colors"
        >
          <MapIcon className="h-3 w-3" /> View Map & Route
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Navigation className="h-5 w-5 text-blue-500" />
            {startPoint ? `Route to ${destinationName}` : `Location: ${destinationName}`}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Interactive map and route planning for {destinationName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          {!startPoint && (
            <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg flex gap-2 text-xs text-yellow-800">
              <Info className="h-4 w-4 shrink-0" />
              <p>Set a starting point in the trip header to see travel times and costs.</p>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
              <p className="text-sm text-muted-foreground">Calculating best routes...</p>
            </div>
          ) : (
            <>
              {routes.length > 0 && (
                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-2">
                  {routes.map((route) => (
                    <button 
                      key={route.id} 
                      onClick={() => setSelectedRouteId(route.id)}
                      className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                        selectedRouteId === route.id 
                        ? 'bg-primary/5 border-primary ring-1 ring-primary/20' 
                        : 'bg-muted/30 border-transparent hover:border-muted-foreground/20'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${
                          route.id.includes('driving') ? 'bg-blue-100 text-blue-600' : 
                          route.id.includes('walking') ? 'bg-green-100 text-green-600' : 
                          'bg-orange-100 text-orange-600'
                        }`}>
                          {route.id.includes('driving') && <Car className="h-4 w-4" />}
                          {route.id.includes('walking') && <Footprints className="h-4 w-4" />}
                          {route.id.includes('cycling') && <Bike className="h-4 w-4" />}
                        </div>
                        <div>
                          <span className="font-bold capitalize block text-sm">{route.label}</span>
                          <span className="text-[10px] text-muted-foreground">{route.distanceKm.toFixed(1)} km</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="font-bold text-primary text-sm">{route.durationMin} min</span>
                        <span className="text-[10px] font-medium text-green-600">{route.estimatedCost}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <div className="rounded-xl overflow-hidden border h-[350px] relative shadow-inner">
                <div ref={mapRef} className="w-full h-full" />
                {!window.L && (
                  <div className="absolute inset-0 flex items-center justify-center bg-muted/50">
                    <div className="animate-pulse text-sm text-muted-foreground">Loading interactive map...</div>
                  </div>
                )}
              </div>
              
              <div className="flex items-center justify-between">
                <p className="text-[10px] text-muted-foreground">
                  * Click a route above to highlight it on the map.
                </p>
                <Button 
                  variant="link" 
                  size="sm" 
                  className="text-[11px] h-auto p-0 gap-1"
                  onClick={() => window.open(getDirectionsUrl(), '_blank')}
                >
                  View on OpenStreetMap <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default MapRouteView;
