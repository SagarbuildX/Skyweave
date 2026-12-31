
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(
  cors({
    origin: "http://localhost:5173"
  })
);

app.use(express.json());

// 1. Backend health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    project: "Skyweave",
    message: "Skyweave backend is running!"
  });
});

// 2. Search locations using Open-Meteo Geocoding API
app.get("/api/locations/search", async (req, res) => {
  const name = String(req.query.name || "").trim();

  if (name.length < 2) {
    return res.status(400).json({
      success: false,
      message: "Enter at least 2 characters."
    });
  }

  try {
    const url = new URL(
      "https://geocoding-api.open-meteo.com/v1/search"
    );

    url.searchParams.set("name", name);
    url.searchParams.set("count", "8");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    // India-first location search
    const countryCode = String(
      req.query.countryCode || "IN"
    ).toUpperCase();

    url.searchParams.set("countryCode", countryCode);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Location provider request failed.");
    }

    const data = await response.json();

    const results = (data.results || []).map((place) => ({
      id: place.id,
      name: place.name,
      country: place.country,
      state: place.admin1 || "",
      latitude: place.latitude,
      longitude: place.longitude,
      elevation: place.elevation ?? null,
      timezone: place.timezone || null
    }));

    res.json({
      success: true,
      results
    });

  } catch (error) {
    console.error("Location search error:", error.message);

    res.status(502).json({
      success: false,
      message: "Unable to search locations right now."
    });
  }
});

// 3. Get 7-day weather forecast
app.get("/api/weather/forecast", async (req, res) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid latitude and longitude are required."
    });
  }

  try {
    const url = new URL(
      "https://api.open-meteo.com/v1/forecast"
    );

    const params = {
      latitude,
      longitude,
      current: [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "is_day",
        "precipitation",
        "weather_code",
        "wind_speed_10m"
      ].join(","),

      hourly: [
        "temperature_2m",
        "precipitation_probability",
        "precipitation",
        "weather_code",
        "wind_speed_10m"
      ].join(","),

      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_sum",
        "precipitation_probability_max",
        "uv_index_max",
        "sunrise",
        "sunset"
      ].join(","),

      forecast_days: "7",
      timezone: "auto"
    };

    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, String(value));
    });

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Weather provider request failed.");
    }

    const data = await response.json();

    res.json({
      success: true,
      source: "Open-Meteo",
      fetchedAt: new Date().toISOString(),
      data
    });

  } catch (error) {
    console.error("Weather error:", error.message);

    res.status(502).json({
      success: false,
      message: "Unable to fetch weather data right now."
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log("----------------------------------");
  console.log("SKYWEAVE BACKEND STARTED");
  console.log(`Server: http://localhost:${PORT}`);
  console.log("----------------------------------");
});
