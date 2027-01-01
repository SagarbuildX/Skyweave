
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  CloudSun,
  LayoutDashboard,
  CalendarDays,
  GitCompare,
  Map,
  ShieldAlert,
  ChartLine,
  BrainCircuit,
  Search,
  MapPin,
  Droplets,
  Wind,
  Thermometer,
  Activity,
  ArrowUpRight,
  Bell,
  Settings,
  Cloud,
  Sun,
  CloudRain,
  CloudSnow,
  CloudLightning,
  RefreshCw,
  Clock3,
  AlertCircle
} from "lucide-react";

import WeatherBackground from "./components/WeatherBackground";

import {
  checkBackend,
  searchLocations,
  getWeatherForecast
} from "./services/weatherApi";

import "./App.css";

// ==========================================
// NAVIGATION
// ==========================================

const menuItems = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Forecast Explorer", icon: CalendarDays },
  { name: "Model Comparison", icon: GitCompare },
  { name: "Weather Maps", icon: Map },
  { name: "Alerts & Risks", icon: ShieldAlert },
  { name: "Historical Analytics", icon: ChartLine },
  { name: "AI Insights", icon: BrainCircuit }
];

const moduleDescriptions = {
  "Forecast Explorer": {
    description: "Explore hourly and daily weather conditions for your selected location.",
    features: [
      "Hourly temperature and precipitation outlook",
      "Seven-day temperature forecast",
      "Rain probability and daily rainfall",
      "Forecast source and update information"
    ]
  },
  "Model Comparison": {
    description: "Compare numerical weather prediction models and understand forecast differences.",
    features: [
      "ECMWF and GFS model outputs",
      "Temperature and rainfall comparison",
      "Model disagreement analysis",
      "Ensemble probability and uncertainty"
    ]
  },
  "Weather Maps": {
    description: "Explore geographical weather information through interactive map layers.",
    features: [
      "Interactive geographical map",
      "Temperature and precipitation layers",
      "Wind patterns",
      "Weather station information"
    ]
  },
  "Alerts & Risks": {
    description: "Review official weather warnings and weather-related advisories.",
    features: [
      "Official IMD warnings",
      "Heavy rainfall advisories",
      "Heat and cold alerts",
      "Location-based alert management"
    ]
  },
  "Historical Analytics": {
    description: "Study historical weather patterns and verify previous forecast performance.",
    features: [
      "Historical temperature trends",
      "Rainfall analysis",
      "MAE and RMSE evaluation",
      "Location-wise model performance"
    ]
  },
  "AI Insights": {
    description: "Explore machine-learning based weather analysis and prediction uncertainty.",
    features: [
      "Forecast bias correction",
      "Weather anomaly detection",
      "Ensemble probability analysis",
      "Natural-language weather explanations"
    ]
  }
};

// ==========================================
// WEATHER CONDITION INTERPRETATION
// ==========================================

function getWeatherInfo(code, isDay = 1) {
  const value = Number(code);

  if (value === 0) {
    return {
      label: "Clear Sky",
      Icon: isDay ? Sun : CloudSun
    };
  }

  if (value === 1) {
    return {
      label: "Mainly Clear",
      Icon: isDay ? CloudSun : Cloud
    };
  }

  if (value === 2) {
    return {
      label: "Partly Cloudy",
      Icon: CloudSun
    };
  }

  if (value === 3) {
    return {
      label: "Overcast",
      Icon: Cloud
    };
  }

  if ([45, 48].includes(value)) {
    return {
      label: "Fog",
      Icon: Cloud
    };
  }

  if ([51, 53, 55, 56, 57].includes(value)) {
    return {
      label: "Drizzle",
      Icon: CloudRain
    };
  }

  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(value)) {
    return {
      label: "Rain",
      Icon: CloudRain
    };
  }

  if ([71, 73, 75, 77, 85, 86].includes(value)) {
    return {
      label: "Snow",
      Icon: CloudSnow
    };
  }

  if ([95, 96, 99].includes(value)) {
    return {
      label: "Thunderstorm",
      Icon: CloudLightning
    };
  }

  return {
    label: "Weather Conditions",
    Icon: CloudSun
  };
}

// ==========================================
// DATE AND TIME FORMATTING
// ==========================================

function formatHour(value) {
  if (!value) return "--";

  const time = value.split("T")[1];

  if (!time) return "--";

  const [hour, minute] = time.split(":").map(Number);

  const date = new Date();
  date.setHours(hour, minute || 0, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
}

function formatDay(value, index) {
  if (index === 0) return "Today";

  return new Date(`${value}T12:00:00`).toLocaleDateString(
    "en-IN",
    { weekday: "short" }
  );
}

// ==========================================
// ERROR MESSAGE HELPER
// ==========================================

function getErrorMessage(error) {
  if (
    error?.message === "Failed to fetch" ||
    error?.name === "TypeError"
  ) {
    return "Skyweave backend se connection nahi ho pa raha. Please backend terminal check karo.";
  }

  return error?.message || "Request complete nahi ho saki. Dobara try karo.";
}

// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {

  // APPLICATION STATES

  const [activePage, setActivePage] = useState("Overview");

  const [search, setSearch] = useState("");
  const [locations, setLocations] = useState([]);

  const [selectedLocation, setSelectedLocation] = useState(null);

  const [weather, setWeather] = useState(null);

  const [backendStatus, setBackendStatus] = useState("checking");

  const [searchLoading, setSearchLoading] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [searchError, setSearchError] = useState("");
  const [weatherError, setWeatherError] = useState("");

  const [lastUpdated, setLastUpdated] = useState("");

  // ========================================
  // BACKEND HEALTH MONITOR
  // ========================================

  const verifyBackend = useCallback(async () => {
    try {
      await checkBackend();

      setBackendStatus("online");

      return true;
    } catch {
      setBackendStatus("offline");

      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function checkConnection() {
      try {
        await checkBackend();

        if (active) {
          setBackendStatus("online");
        }
      } catch {
        if (active) {
          setBackendStatus("offline");
        }
      }
    }

    checkConnection();

    const interval = window.setInterval(
      checkConnection,
      15000
    );

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  // ========================================
  // LOCATION SEARCH
  // ========================================

  async function handleSearch(event) {
    event.preventDefault();

    const query = search.trim();

    if (query.length < 2) {
      setSearchError("Please enter at least 2 characters.");
      setLocations([]);
      return;
    }

    setSearchLoading(true);
    setSearchError("");
    setLocations([]);

    try {
      const connected = await verifyBackend();

      if (!connected) {
        throw new Error("BACKEND_OFFLINE");
      }

      const results = await searchLocations(query);

      if (!Array.isArray(results) || results.length === 0) {
        setSearchError("No matching location found. Please check the spelling.");
      } else {
        setLocations(results);
      }

    } catch (error) {
      if (error.message === "BACKEND_OFFLINE") {
        setSearchError(
          "Backend server is not running. Start it from the VS Code backend terminal."
        );
      } else {
        setSearchError(getErrorMessage(error));
      }
    } finally {
      setSearchLoading(false);
    }
  }

  // ========================================
  // SELECT LOCATION AND FETCH WEATHER
  // ========================================

  async function selectLocation(place) {

    setSelectedLocation(place);

    // Correct backend field: state, not admin1
    setSearch(
      `${place.name}${place.state ? ", " + place.state : ""}`
    );

    setLocations([]);
    setSearchError("");
    setWeatherError("");

    setWeatherLoading(true);
    setWeather(null);
    setLastUpdated("");

    try {
      const connected = await verifyBackend();

      if (!connected) {
        throw new Error("BACKEND_OFFLINE");
      }

      const result = await getWeatherForecast(
        place.latitude,
        place.longitude
      );

      if (!result?.data?.current || !result?.data?.daily) {
        throw new Error("Weather data is incomplete.");
      }

      setWeather(result.data);

      setLastUpdated(
        result.fetchedAt || new Date().toISOString()
      );

    } catch (error) {
      if (error.message === "BACKEND_OFFLINE") {
        setWeatherError(
          "Backend server is unavailable. Start the backend and try again."
        );
      } else {
        setWeatherError(getErrorMessage(error));
      }
    } finally {
      setWeatherLoading(false);
    }
  }

  // ========================================
  // WEATHER DATA
  // ========================================

  const current = weather?.current;
  const daily = weather?.daily;
  const hourly = weather?.hourly;

  const currentInfo = current
    ? getWeatherInfo(current.weather_code, current.is_day)
    : {
        label: "Select a location",
        Icon: CloudSun
      };

  const CurrentIcon = currentInfo.Icon;

  // Next six hours

  const startIndex = useMemo(() => {
    if (!hourly?.time?.length) return 0;

    const index = hourly.time.findIndex(
      (time) => time >= (current?.time || "")
    );

    return index < 0 ? 0 : index;

  }, [hourly, current]);

  const nextHours =
    hourly?.time?.slice(startIndex, startIndex + 6) || [];

  // Weather metrics

  const metrics = [
    {
      title: "Feels Like",
      value: current?.apparent_temperature != null
        ? `${Math.round(current.apparent_temperature)}°C`
        : "--°C",
      detail: "Apparent temperature",
      icon: Thermometer
    },
    {
      title: "Humidity",
      value: current?.relative_humidity_2m != null
        ? `${current.relative_humidity_2m}%`
        : "--%",
      detail: "Relative humidity",
      icon: Droplets
    },
    {
      title: "Wind Speed",
      value: current?.wind_speed_10m != null
        ? `${current.wind_speed_10m} km/h`
        : "--",
      detail: "Near-surface wind",
      icon: Wind
    },
    {
      title: "Precipitation",
      value: current?.precipitation != null
        ? `${current.precipitation} mm`
        : "-- mm",
      detail: "Current precipitation",
      icon: Activity
    }
  ];

  const selectedModule = moduleDescriptions[activePage];

  // ========================================
  // MAIN RENDER
  // ========================================

  return (

    <div className="app-shell">

      {/* DYNAMIC WEATHER BACKGROUND */}

  <WeatherBackground
  weatherCode={current?.weather_code}
  isDay={current?.is_day ?? 1}
/>

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">

          <div className="brand-logo">
            <CloudSun size={27} />
          </div>

          <div>
            <h1>SKYWEAVE</h1>
            <p>WEATHER INTELLIGENCE</p>
          </div>

        </div>

        <p className="menu-heading">
          WORKSPACE
        </p>

        <nav className="navigation">

          {menuItems.map((item) => {

            const Icon = item.icon;

            return (
              <button
                type="button"
                key={item.name}
                onClick={() => setActivePage(item.name)}
                className={
                  activePage === item.name
                    ? "nav-item active"
                    : "nav-item"
                }
                aria-current={
                  activePage === item.name ? "page" : undefined
                }
              >

                <Icon size={19} />

                <span>{item.name}</span>

              </button>
            );
          })}

        </nav>

        <div className="sidebar-bottom">

          <p className="menu-heading">
            SYSTEM
          </p>

          <div className="system-status">

            <span
              className={
                backendStatus === "online"
                  ? "green-dot"
                  : "yellow-dot"
              }
            />

            {backendStatus === "online"
              ? "Backend Connected"
              : backendStatus === "checking"
              ? "Checking Backend"
              : "Backend Offline"}

          </div>

          <p className="version">
            SKYWEAVE v0.2.1
          </p>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="breadcrumb">

            <span>WORKSPACE</span>
            <span>/</span>

            <strong>
              {activePage.toUpperCase()}
            </strong>

          </div>

          <div className="topbar-right">

            <span className="system-label">

              <span
                className={
                  backendStatus === "online"
                    ? "green-dot"
                    : "yellow-dot"
                }
              />

              {backendStatus === "online"
                ? "API CONNECTED"
                : backendStatus === "checking"
                ? "CHECKING API"
                : "API OFFLINE"}

            </span>

            <button
              type="button"
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </button>

            <button
              type="button"
              className="icon-button"
              aria-label="Settings"
            >
              <Settings size={19} />
            </button>

          </div>

        </header>

        {/* =================================
            OVERVIEW PAGE
        ================================= */}

        {activePage === "Overview" && (

          <>

            {/* INTRO */}

            <section className="page-intro">

              <div>

                <p className="eyebrow">
                  WEATHER INTELLIGENCE PLATFORM
                </p>

                <h2>
                  Weather, understood.
                </h2>

                <p className="intro-description">
                  Explore weather conditions, analyse multiple forecast
                  models and understand what might be coming next.
                </p>

              </div>

              <div className="live-badge">
                {selectedLocation ? "LOCATION SELECTED" : "SKYWEAVE"}
              </div>

            </section>

            {/* SEARCH */}

            <section className="search-area">

              <form
                className="search-panel"
                onSubmit={handleSearch}
              >

                <MapPin size={20} />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSearchError("");
                    setLocations([]);
                  }}
                  placeholder="Search city, district or location..."
                  aria-label="Search location"
                />

                <button
                  type="submit"
                  disabled={searchLoading}
                >

                  {searchLoading
                    ? <RefreshCw size={17} className="spin-icon" />
                    : <Search size={17} />}

                  {searchLoading
                    ? "Searching..."
                    : "Search Location"}

                </button>

              </form>

              {searchError && (

                <p className="search-error" role="alert">
                  <AlertCircle size={14} />
                  {searchError}
                </p>

              )}

              {/* LOCATION RESULTS */}

              {locations.length > 0 && (

                <div className="location-results">

                  <p className="results-heading">
                    SELECT A LOCATION
                  </p>

                  {locations.map((place) => (

                    <button
                      key={`${place.id}-${place.latitude}-${place.longitude}`}
                      className="location-result"
                      onClick={() => selectLocation(place)}
                      type="button"
                    >

                      <MapPin size={19} />

                      <div>

                        <strong>
                          {place.name}
                        </strong>

                        <span>
                          {[place.state, place.country]
                            .filter(Boolean)
                            .join(", ")}
                        </span>

                      </div>

                      <ArrowUpRight size={17} />

                    </button>

                  ))}

                </div>

              )}

            </section>

            {/* WEATHER ERROR */}

            {weatherError && (

              <div className="weather-error" role="alert">
                <AlertCircle size={16} />
                {weatherError}
              </div>

            )}

            {/* CURRENT WEATHER */}

            <section className="weather-hero">

              <div className="hero-content">

                <p className="hero-label">
                  <MapPin size={15} />
                  CURRENT WEATHER
                </p>

                <h3>
                  {selectedLocation
                    ? `${selectedLocation.name}, ${selectedLocation.state || selectedLocation.country}`
                    : "Select your location"}
                </h3>

                <p>
                  {weatherLoading
                    ? "Fetching latest weather information..."
                    : current
                    ? currentInfo.label
                    : "Search and select a city to see its weather."}
                </p>

                <div className="hero-temperature">

                  {weatherLoading
                    ? "--"
                    : current
                    ? Math.round(current.temperature_2m)
                    : "--"}

                  <span>°C</span>

                </div>

                <div className="hero-condition">

                  {weatherLoading
                    ? <RefreshCw size={19} className="spin-icon" />
                    : <CurrentIcon size={20} />}

                  {weatherLoading
                    ? "Loading weather..."
                    : current?.apparent_temperature != null
                    ? `Feels like ${Math.round(current.apparent_temperature)}°C`
                    : "Live weather connection ready"}

                </div>

              </div>

              <div className="hero-visual">

                <CurrentIcon
                  className="hero-cloud"
                  size={115}
                  strokeWidth={1.1}
                />

              </div>

              <span className="demo-label">
                {current
                  ? "SOURCE: OPEN-METEO"
                  : "LIVE DATA NOT LOADED"}
              </span>

            </section>

            {/* WEATHER METRICS */}

            <section className="metrics-grid">

              {metrics.map((item) => {

                const Icon = item.icon;

                return (

                  <article
                    className="metric-card"
                    key={item.title}
                  >

                    <div className="metric-top">

                      <span>{item.title}</span>

                      <Icon size={21} />

                    </div>

                    <h3>
                      {weatherLoading ? "--" : item.value}
                    </h3>

                    <p>{item.detail}</p>

                  </article>

                );
              })}

            </section>

            {/* HOURLY FORECAST */}

            <section className="panel hourly-panel">

              <div className="panel-heading">

                <div>
                  <h3>Hourly Forecast</h3>
                  <p>Upcoming weather conditions</p>
                </div>

                <Clock3 size={21} />

              </div>

              {nextHours.length > 0 ? (

                <div className="hourly-strip">

                  {nextHours.map((time, index) => {

                    const actualIndex = startIndex + index;

                    const info = getWeatherInfo(
                      hourly.weather_code?.[actualIndex],
                      current?.is_day ?? 1
                    );

                    const Icon = info.Icon;

                    return (

                      <div
                        className="hourly-card"
                        key={time}
                      >

                        <span>
                          {index === 0 ? "Now" : formatHour(time)}
                        </span>

                        <Icon size={25} />

                        <strong>
                          {hourly.temperature_2m?.[actualIndex] != null
                            ? `${Math.round(hourly.temperature_2m[actualIndex])}°`
                            : "--"}
                        </strong>

                        <small>
                          {hourly.precipitation_probability?.[actualIndex] ?? "--"}% rain
                        </small>

                      </div>

                    );
                  })}

                </div>

              ) : (

                <div className="forecast-placeholder">

                  <Clock3 size={30} />

                  <h4>Hourly data not available</h4>

                  <p>
                    Select a location to load the hourly forecast.
                  </p>

                </div>

              )}

            </section>

            {/* LOWER PANELS */}

            <section className="content-grid">

              {/* DAILY FORECAST */}

              <article className="panel">

                <div className="panel-heading">

                  <div>
                    <h3>7-Day Forecast</h3>
                    <p>Daily weather outlook</p>
                  </div>

                  <CalendarDays size={21} />

                </div>

                {daily?.time?.length > 0 ? (

                  <div className="daily-list">

                    {daily.time.slice(0, 7).map((date, index) => {

                      const info = getWeatherInfo(
                        daily.weather_code?.[index]
                      );

                      const Icon = info.Icon;

                      return (

                        <div
                          className="daily-row"
                          key={date}
                        >

                          <strong className="daily-day">
                            {formatDay(date, index)}
                          </strong>

                          <div className="daily-condition">
                            <Icon size={19} />
                            <span>{info.label}</span>
                          </div>

                          <span className="daily-rain">
                            {daily.precipitation_probability_max?.[index] ?? "--"}%
                          </span>

                          <strong className="daily-temp">
                            {daily.temperature_2m_max?.[index] != null
                              ? `${Math.round(daily.temperature_2m_max[index])}°`
                              : "--"}

                            <span>
                              {" / "}
                              {daily.temperature_2m_min?.[index] != null
                                ? `${Math.round(daily.temperature_2m_min[index])}°`
                                : "--"}
                            </span>
                          </strong>

                        </div>

                      );
                    })}

                  </div>

                ) : (

                  <div className="forecast-placeholder">

                    <CalendarDays size={34} />

                    <h4>Forecast data will appear here</h4>

                    <p>
                      Search and select a location to load the seven-day forecast.
                    </p>

                  </div>

                )}

              </article>

              {/* WEATHER INTELLIGENCE */}

              <article className="panel">

                <div className="panel-heading">

                  <div>
                    <h3>Weather Intelligence</h3>
                    <p>Our prediction engine</p>
                  </div>

                  <BrainCircuit size={23} />

                </div>

                <div className="intelligence-item">

                  <div className="intelligence-icon">
                    <GitCompare size={19} />
                  </div>

                  <div>
                    <strong>Model Comparison</strong>
                    <p>Compare multiple weather models.</p>
                  </div>

                </div>

                <div className="intelligence-item">

                  <div className="intelligence-icon">
                    <Activity size={19} />
                  </div>

                  <div>
                    <strong>Prediction Confidence</strong>
                    <p>Analyse forecast uncertainty.</p>
                  </div>

                </div>

                <div className="intelligence-item">

                  <div className="intelligence-icon">
                    <ChartLine size={19} />
                  </div>

                  <div>
                    <strong>Historical Verification</strong>
                    <p>Measure previous forecast accuracy.</p>
                  </div>

                </div>

              </article>

            </section>

            {/* FOOTER */}

            <footer className="footer">

              <span>© 2026 SKYWEAVE</span>

              <span>
                {selectedLocation
                  ? `Weather: ${selectedLocation.name}`
                  : "WEATHER INTELLIGENCE PLATFORM"}
              </span>

              <span>
                {lastUpdated
                  ? `Updated: ${new Date(lastUpdated).toLocaleTimeString("en-IN")}`
                  : "Waiting for weather data"}
              </span>

            </footer>

          </>

        )}

        {/* OTHER NAVIGATION MODULES */}

        {selectedModule && (

          <section className="page-content-section">

            <div className="page-title">

              <p className="eyebrow">
                SKYWEAVE WEATHER INTELLIGENCE
              </p>

              <h2>{activePage}</h2>

              <p>{selectedModule.description}</p>

            </div>

            <article className="coming-soon-panel">

              <div className="coming-icon">
                <Settings size={28} />
              </div>

              <span className="development-label">
                UNDER DEVELOPMENT
              </span>

              <h3>
                This module is part of the Skyweave roadmap.
              </h3>

              <p>
                Is section ke data integration aur analysis features
                upcoming development phases mein implement honge.
              </p>

              <div className="planned-features">

                <h4>PLANNED CAPABILITIES</h4>

                {selectedModule.features.map((feature) => (

                  <div
                    className="planned-feature"
                    key={feature}
                  >
                    <ArrowUpRight size={15} />
                    {feature}
                  </div>

                ))}

              </div>

            </article>

          </section>

        )}

      </main>

    </div>
  );
}
