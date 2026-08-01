# FoodBridge – Donate Food, Feed People

FoodBridge is a premium, responsive web application connecting restaurants, individuals, and NGOs for food donation. It is built using **React + Tailwind CSS** (frontend) and **Node.js + Express.js + SQLite** (backend).

---

## Key Features

1. **Simple UI for Older Generations**:
   - **Simple Mode Toggle**: Accessible button at the top header that immediately boosts text sizes, applies high-contrast styling (yellow/white on solid black), and switches to simpler action verbs (e.g., "Give Food Now ❤️" instead of "Submit Donation").
   - **Text-to-Speech Assist**: Speech synthesis reads descriptions of inputs, NGO distances, and button actions aloud on hover/focus.
2. **Nearest NGO Finding System**:
   - Automatically asks for browser Geolocation permission.
   - Calculates geographic distance to available NGOs in real-time (using the Haversine mathematical model on the SQL coordinates).
   - Dynamically sorts NGO listings from nearest to furthest.
   - Embeds an interactive, keyless map container powered by **Leaflet & OpenStreetMap**.
3. **AI Food Quantity Prediction**:
   - Analyzes user food category and portion count input, outputting visual estimations (e.g., *"10 meals can feed roughly 10 people"*).
4. **Email Notification System**:
   - Triggers Nodemailer alerts when a donation is created.
   - Logs details to the backend terminal with test URLs for developers, and targets `vanshagnihotri520@gmail.com` as requested.

---

## Running the Application

### 1. Prerequisites
- **Node.js** (v18 or higher is recommended. Your system has v24.11.1 installed).
- **NPM** (Your system has v11.6.2 installed).

---

### 2. Backend Setup & Run

1. Open your terminal in the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies (already executed by the agent):
   ```bash
   npm install
   ```
3. Start the server (runs on port 5000):
   ```bash
   npm run dev
   ```
   *Note: On start, SQLite will auto-generate `foodbridge.db` and insert three sample NGOs in Kanpur, India for coordinates matching.*

---

### 3. Frontend Setup & Run

1. Open a separate terminal in the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies (already executed by the agent):
   ```bash
   npm install
   ```
3. Run the development server (runs on port 3000):
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## Testing / Evaluation Checklist

- [ ] **Accessibility (Simple Mode)**: Click the speaker button in the top right. View the contrast changes and listen to the voice guidelines. Hover over the buttons to verify audio output.
- [ ] **Guest Donations**: Go to `/donate`, fill out the form, click **Get Current Location**, and see the AI meal predictor update. Submit to see the confirmation card and email print logs.
- [ ] **NGO Pickup flow**: Log in with mock NGO account:
  - **Email**: `helpinghands@ngo.org`
  - **Password**: `password123`
  - Accept pending donation requests and mark them as Completed.
