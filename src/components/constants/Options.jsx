export const SelectBudgetOptions = [
    {
        id:1,
        title:"Cheap",
        desc: "Economize and Save"
    },
    {
        id: 2,
        title:"Moderate",
        desc: "Balance Cost and Comfort"
    },
    {
        id:3,
        title:"Luxury",
        desc: "Induldge without Limits"
    },
]

export const SelectNoOfPersons = [
    {
        id:1,
        title: "Solo",
        desc: "Discovering on Your Own",
        no: "1 Person"
    },
    {
        id:2,
        title: "Partner",
        desc: "Exploring with a Loved One",
        no: "2 People"
    },
    {
        id:3,
        title: "Family",
        desc: "Fun for All Ages",
        no: "3 to 5 People"
    },
    {
        id:4,
        title: "Friends",
        desc: "Adventure with Your Crew",
        no: "5 to 10 People"
    },
]

// export const PROMPT = `Generate a travel itinerary for {location} for {noOfDays} days.
// Include hotels, places, and daily plans.

// Return ONLY valid JSON.
// Do not include explanations, markdown, or extra text.
// The response must start with { and end with }`

export const PROMPT = `Generate a concise travel itinerary for {location} for {noOfDays} days.
Budget: {Budget}.
Travelers: {People}.

Return ONLY valid JSON.
No explanations, no markdown, no extra text.
Ensure the response is compact and NOT truncated.

Structure:
{
  "location": "{location}",
  "trip_summary": "Concise summary.",
  "hotels": [
    {
      "name": "Hotel Name",
      "description": "Short description",
      "address": "Full address",
      "geo_location": {"latitude": 0.0, "longitude": 0.0},
      "rating": "4.5",
      "price": "Price info",
      "timings": "Check-in/out",
      "image_url": "Valid Unsplash or Pexels image URL related to this hotel"
    }
  ],
  "itinerary": [
    {
      "day": 1,
      "title": "Day Title",
      "places": [
        {
          "name": "Place Name",
          "address": "Address",
          "geo_location": {"latitude": 0.0, "longitude": 0.0},
          "description": "Short desc",
          "details": "Short details",
          "pricing": "Ticket info",
          "timings": "Opening hours",
          "image_url": "Valid Unsplash or Pexels image URL related to this place"
        }
      ]
    }
  ]
}

Strict Rules:
- Top-level keys: "location", "trip_summary", "hotels", "itinerary".
- "hotels": Array of 3-4 recommended hotels.
- "itinerary": Array of daily plan objects.
- Each day MUST be an object with "day", "title", and "places" (array).
- "geo_location": Valid numeric lat/lng.
- "image_url": You MUST provide a real, working image URL from Unsplash or Pexels for every hotel and place.
- Be concise to ensure the entire JSON fits in the response.
- Response must start with { and end with }.`;
