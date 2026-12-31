
const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

// Common API response handler
async function apiRequest(endpoint) {
  const response = await fetch(`${API_BASE}${endpoint}`);

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("Invalid response received from server.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || "Something went wrong with the weather API."
    );
  }

  return result;
}

// 1. Check backend connection
export async function checkBackend() {
  return apiRequest("/api/health");
}

// 2. Search cities and locations
export async function searchLocations(name) {
  const params = new URLSearchParams({
    name: name.trim(),
    countryCode: "IN"
  });

  const result = await apiRequest(
    `/api/locations/search?${params.toString()}`
  );

  return result.results || [];
}

// 3. Fetch weather forecast
export async function getWeatherForecast(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude)
  });

  const result = await apiRequest(
    `/api/weather/forecast?${params.toString()}`
  );

  return result;
}
