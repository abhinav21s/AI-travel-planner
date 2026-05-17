import { Input } from "@/components/ui/input";
import React, { useContext, useEffect, useState } from "react";
import {
  PROMPT,
  SelectBudgetOptions,
  SelectNoOfPersons,
} from "../../constants/Options";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogClose,
  DialogFooter,
} from "@/components/ui/dialog";
import { FcGoogle } from "react-icons/fc";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";
import { 
  MapPin, 
  Calendar, 
  Wallet, 
  Users, 
  PlaneTakeoff, 
  AlertTriangle,
  User,
  Users2,
  Handshake,
  Compass
} from "lucide-react";

import { LogInContext } from "@/Context/LogInContext/Login";

import { db } from "@/Service/Firebase";
import { doc, setDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

const PersonIcons = {
  "Solo": User,
  "Partner": Users,
  "Family": Users2,
  "Friends": Handshake,
};

function CreateTrip({createTripPageRef}) {
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [formData, setFormData] = useState({});
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const { user, loginWithPopup, isAuthenticated } = useContext(LogInContext);

  const handleInputChange = (name, value) => {
    setFormData((prevState) => ({ ...prevState, [name]: value }));
  };

  const SignIn = async () => {
    loginWithPopup();
  };

  

  const SaveUser = async () => {
    const User = JSON.parse(localStorage.getItem("User"));
    const id = User?.email;
    if (id) {
      await setDoc(doc(db, "Users", id), {
        userName: User?.name || "",
        userEmail: User?.email || "",
        userPicture: User?.picture || "",
        userNickname: User?.nickname || "",
      });
    }
  };

  useEffect(() => {
    if (user && isAuthenticated) {
      localStorage.setItem("User", JSON.stringify(user));
      SaveUser();
    }
  }, [user]);

  useEffect(() => {
    const query = locationQuery.trim();

    if (query.length < 3) {
      setLocationResults([]);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        setIsSearchingLocation(true);
        const params = new URLSearchParams({
          q: query,
          format: "json",
          addressdetails: "1",
          limit: "5",
        });

        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?${params.toString()}`,
          {
            signal: controller.signal,
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Location search failed");
        }

        const results = await response.json();
        setLocationResults(results);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Location search error:", error);
          setLocationResults([]);
        }
      } finally {
        setIsSearchingLocation(false);
      }
    }, 350);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [locationQuery]);

  const SaveTrip = async (TripData) => {
    const User = JSON.parse(localStorage.getItem("User"));
    const id = Date.now().toString();
    setIsLoading(true);
    await setDoc(doc(db, "Trips", id), {
      tripId: id,
      userSelection: formData,
      tripData: TripData,

      userName: User?.name,
      userEmail: User?.email,
    });
    setIsLoading(false);
    localStorage.setItem("Trip", JSON.stringify(TripData));
    localStorage.setItem("UserSelection", JSON.stringify(formData));

    navigate("/my-trips/" + id);
  };

  const generateTrip = async () => {
    if (!isAuthenticated) {
      toast("Sign In to continue", {
        icon: <AlertTriangle className="text-yellow-500" />,
      });
      return setIsDialogOpen(true);
    }
    if (
      !formData?.noOfDays ||
      !formData?.location ||
      !formData?.People ||
      !formData?.Budget
    ) {
      return toast.error("Please fill out every field or select every option.");
    }
    if (formData?.noOfDays > 25) {
      return toast.error("Please enter Trip Days less then 5");
    }
    if (formData?.noOfDays < 1) {
      return toast.error("Invalid number of Days");
    }
    const FINAL_PROMPT = PROMPT.replace(/{location}/g, formData?.location)
      .replace(/{noOfDays}/g, formData?.noOfDays)
      .replace(/{People}/g, formData?.People)
      .replace(/{Budget}/g, formData?.Budget);

    try {
      const toastId = toast.loading("Generating Trip", {
        icon: <PlaneTakeoff className="animate-pulse text-blue-500" />,
      });

      setIsLoading(true);
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL || "http://localhost:5000"}/api/generate-trip`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    prompt: FINAL_PROMPT,
  }),
});

const data = await response.json();
if (!data.result) {
  console.error("AI returned empty result:", data);
  setIsLoading(false);
  return;
}

let trip;
try {
  let jsonString = data.result;
  // If AI wraps JSON in markdown code blocks, extract it
  if (jsonString.includes('```json')) {
    jsonString = jsonString.split('```json')[1].split('```')[0];
  } else if (jsonString.includes('```')) {
    jsonString = jsonString.split('```')[1].split('```')[0];
  }
  
  // Clean any leading/trailing whitespace or invisible characters (like BOM)
  jsonString = jsonString.trim().replace(/^\uFEFF/, '');
  
  trip = JSON.parse(jsonString);
} catch (e) {
  console.error("Invalid JSON from AI:", data.result);
  setIsLoading(false);
  toast.dismiss();
  toast.error("AI returned an invalid response format. Please try again.");
  return;
}

      setIsLoading(false);
      SaveTrip(trip);

      toast.dismiss(toastId);
      toast.success("Trip Generated Successfully");
    } catch (error) {
      setIsLoading(false);
      toast.dismiss();
      toast.error("Failed to generate trip. Please try again.");
      console.error(error);
    }
  };

  return (
    <div ref={createTripPageRef} className="mt-10 px-4 md:px-0 max-w-4xl mx-auto">
      <div className="text-center space-y-4">
        <h2 className="text-3xl md:text-5xl font-bold flex items-center justify-center gap-3">
          <Compass className="h-8 w-8 md:h-12 md:w-12 text-primary" />
          <span className="bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent">
            Share Your Travel Preferences
          </span>
        </h2>
        <p className="text-muted-foreground text-md md:text-xl max-w-2xl mx-auto">
          Embark on your dream adventure with just a few simple details. <br />
          <span className="font-bold text-blue-600">VoyageValt</span> will curate a personalized itinerary, crafted to match your unique preferences!
        </p>
      </div>

      <div className="form mt-16 space-y-12">
        {/* Destination */}
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-lg md:text-xl font-semibold">
            <MapPin className="text-blue-500" />
            <span>Where do you want to explore?</span>
          </label>
          <div className="relative">
            <Input
              className="h-12 text-lg"
              placeholder="Search a city or place"
              value={locationQuery}
              onChange={(event) => {
                setLocationQuery(event.target.value);
                handleInputChange("location", event.target.value);
              }}
            />

            {(locationResults.length > 0 || isSearchingLocation) && (
              <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border bg-background shadow-2xl">
                {isSearchingLocation ? (
                  <div className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
                    <AiOutlineLoading3Quarters className="animate-spin" />
                    Searching locations...
                  </div>
                ) : (
                  locationResults.map((result) => (
                    <button
                      key={result.place_id}
                      type="button"
                      className="flex items-center gap-3 w-full px-4 py-3 text-left text-sm hover:bg-muted transition-colors border-b last:border-0"
                      onClick={() => {
                        setLocationQuery(result.display_name);
                        setLocationResults([]);
                        handleInputChange("location", result.display_name);
                      }}
                    >
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="truncate">{result.display_name}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Duration */}
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-lg md:text-xl font-semibold">
            <Calendar className="text-orange-500" />
            <span>How long is your trip?</span>
          </label>
          <Input
            className="h-12 text-lg"
            placeholder="Number of days (e.g. 5)"
            type="number"
            min="1"
            max="25"
            onChange={(e) => handleInputChange("noOfDays", e.target.value)}
          />
        </div>

        {/* Budget */}
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-lg md:text-xl font-semibold">
            <Wallet className="text-green-500" />
            <span>What is your budget?</span>
          </label>
          <Input
            className="h-12 text-lg"
            placeholder="Enter budget in ₹ (e.g. 20000)"
            type="number"
            min="1000"
            onChange={(e) => handleInputChange("Budget", e.target.value)}
          />
        </div>

        {/* Travelers */}
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-lg md:text-xl font-semibold">
            <Users className="text-purple-500" />
            <span>Who are you traveling with?</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {SelectNoOfPersons.map((item) => {
              const Icon = PersonIcons[item.title] || Users;
              const isSelected = formData?.People === item.no;
              return (
                <button
                  key={item.id}
                  onClick={() => handleInputChange("People", item.no)}
                  className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 text-center hover:shadow-lg ${
                    isSelected 
                      ? "border-primary bg-primary/5 ring-1 ring-primary" 
                      : "border-muted hover:border-primary/50"
                  }`}
                >
                  <Icon className={`h-8 w-8 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                  <div>
                    <h3 className="font-bold text-sm">{item.title}</h3>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-16 flex flex-col items-center gap-4">
        <Button 
          size="lg"
          className="h-14 px-10 text-lg font-bold rounded-full shadow-xl transition-all hover:scale-105"
          disabled={isLoading} 
          onClick={generateTrip}
        >
          {isLoading ? (
            <AiOutlineLoading3Quarters className="h-6 w-6 animate-spin mr-2" />
          ) : (
            <PlaneTakeoff className="h-6 w-6 mr-2" />
          )}
          {isLoading ? "Generating your journey..." : "Create My Trip"}
        </Button>
        <p className="text-sm text-muted-foreground italic">
          AI will take a moment to craft your perfect itinerary
        </p>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              {user ? "Welcome Back!" : "Sign In to Continue"}
            </DialogTitle>
            <DialogDescription className="text-center pt-2">
              {user
                ? "You are logged in securely with Google."
                : "Sign in to save your trips and access them from any device."}
            </DialogDescription>
          </DialogHeader>
          {!user && (
            <div className="py-6">
              <Button
                onClick={SignIn}
                variant="outline"
                className="w-full h-12 flex gap-3 items-center justify-center text-lg border-2"
              >
                <FcGoogle className="h-6 w-6" />
                Sign In with Google
              </Button>
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" className="w-full">
                Maybe Later
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CreateTrip;
