// server.js
import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

app.post("/get-fares", async (req, res) => {
  const { pickup, drop } = req.body;

  try {
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(pickup)}&destinations=${encodeURIComponent(drop)}&key=${GOOGLE_MAPS_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    console.log("Google API response:", JSON.stringify(data, null, 2));

    const element = data.rows[0].elements[0];
    const distanceKm = element.distance.value / 1000;
    const durationMin = element.duration.value / 60;

    // Fare calculation
    const fares = {
      rapido: calculateFare(distanceKm, durationMin, 'rapido'),
      ola: calculateFare(distanceKm, durationMin, 'ola'),
      uber: calculateFare(distanceKm, durationMin, 'uber'),
      distance: distanceKm.toFixed(2),
      duration: durationMin.toFixed(2)
    };

    res.json(fares);

  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: "Error calculating fare" });
  }
});

function calculateFare(distance, duration, provider) {
  const rateCards = {
    rapido: { base: 20, perKm: 7, perMin: 0.8 },
    ola:    { base: 25, perKm: 9, perMin: 1.2 },
    uber:   { base: 30, perKm: 10, perMin: 1.0 }
  };

  const r = rateCards[provider];
  return Math.round(r.base + (r.perKm * distance) + (r.perMin * duration));
}

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
