🌍 **VoyageValt**

VoyageValt is an AI-powered intelligent travel planner that helps users create personalized trip itineraries based on location, number of days, budget, and preferences.

### 🚀 Features
- 🤖 AI-generated day-wise travel itineraries using Groq LLaMA
- 🏨 Smart hotel recommendations with live images
- 🗺️ Multi-mode route planning with Leaflet and OpenStreetMap integration
- 🚕 Travel options (Walking, Driving, Cycling) with estimated time and cost
- 📍 Nearby attractions discovery
- 🔐 Save & load trips using Firebase Firestore & Authentication

### 🛠️ Tech Stack
**Frontend:** React, Vite, Tailwind CSS, Shadcn UI, Framer Motion  
**Backend:** Node.js, Express.js, Groq SDK  
**AI & APIs:** Groq LLaMA-3.1, OpenStreetMap (Nominatim), Leaflet Maps, Wikimedia API  
**Database & Auth:** Firebase Firestore, Firebase Authentication (Google Login)

---

### 📌 Project Origin

This project started as my own idea. While researching, I found an existing open-source implementation. I cloned the repository, fixed critical bugs (especially with map integration), and significantly extended it by adding route planning, multiple travel mode options with estimated times and costs, and live image fetching.

**Original Base Repository**: https://github.com/satendra03/Journey-Jolt

---

### 💻 Local Setup

#### Prerequisites
- Node.js installed
- Firebase Project
- Groq API Key

#### 1. Clone the repository
```bash
git clone https://github.com/your-username/voyage-valt.git
cd voyage-valt
```

#### 2. Setup Backend
```bash
cd backend
npm install
```
Create a `.env` file in the `backend` folder:
```env
GROQ_API_KEY=your_groq_api_key
```
Start the backend:
```bash
node server.js
```

#### 3. Setup Frontend
```bash
# Go back to root directory
cd ..
npm install
```
Create a `.env` file in the root directory:
```env
VITE_FIREBASE_API_KEY=your_key
VITE_FIREBASE_AUTH_DOMAIN=your_domain
VITE_FIREBASE_PROJECT_ID=your_id
VITE_FIREBASE_STORAGE_BUCKET=your_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_id
VITE_FIREBASE_APP_ID=your_id
VITE_BACKEND_URL=http://localhost:5000
```
Start the frontend:
```bash
npm run dev
```
