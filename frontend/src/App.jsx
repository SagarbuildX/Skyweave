//Appjsx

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
  AlertCircle,
  CheckCircle2
} from "lucide-react";

import WeatherBackground from "./components/WeatherBackground";
import ForecastExplorer from "./pages/ForecastExplorer";
import {
  checkBackend,
  searchLocations,
  getWeatherForecast
} from "./services/weatherApi";

import "./App.css";

// -----------------------------------------------------
// NAVIGATION
// -----------------------------------------------------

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
    description:
      "Explore hourly and daily weather conditions for your selected location.",
    features: [
      "Hourly temperature and precipitation outlook",
      "Seven-day minimum and maximum temperature",
      "Rain probability and daily rainfall",
      "Forecast horizon and source information"
    ]
  },
  "Model Comparison": {
    description:
      "Compare numerical weather prediction models and understand where their forecasts differ.",
    features: [
      "ECMWF and GFS model outputs",
      "Temperature and precipitation comparison",
      "Model disagreement analysis",
      "Ensemble probability and uncertainty"
    ]
  },
  "Weather Maps": {
    description:
      "Explore geographical weather information through interactive map layers.",
    features: [
      "Interactive location map",
      "Temperature and precipitation layers",
      "Wind patterns",
      "Weather station and warning overlays"
    ]
  },
  "Alerts & Risks": {
    description:
      "Review official weather warnings and clearly labelled weather-related advisories.",
    features: [
      "Official IMD warnings",
      "Rainfall and thunderstorm advisories",
      "Heat and cold conditions",
      "Location-based alert history"
    ]
  },
  "Historical Analytics": {
    description:
      "Study historical weather patterns and verify the performance of previous forecasts.",
    features: [
      "Historical temperature and rainfall trends",
      "Forecast-versus-observation comparison",
      "MAE and RMSE evaluation",
      "Location-wise model performance"
    ]
  },
  "AI Insights": {
    description:
      "Understand forecast uncertainty and explore machine-learning based weather analysis.",
    features: [
      "Forecast bias correction",
      "Weather anomaly detection",
      "Ensemble-based probability analysis",
      "Natural-language weather explanations"
    ]
  }
};

// -----------------------------------------------------
// WEATHER CODE HELPERS
// -----------------------------------------------------

function getWeatherInfo(code, isDay = 1) {
  const value = Number(code);

  if (value === 0) {
    return { label: "Clear sky", Icon: isDay ? Sun : CloudSun };
  }

  if (value === 1) {
    return { label: "Mainly clear", Icon: isDay ? CloudSun : Cloud };
  }

  if (value === 2) {
    return { label: "Partly cloudy", Icon: CloudSun };
  }

  if (value === 3) {
    return { label: "Overcast", Icon: Cloud };
  }

  if ([45, 48].includes(value)) {
    return { label: "Fog", Icon: Cloud };
  }

  if ([51, 53, 55, 56, 57].includes(value)) {
    return { label: "Drizzle", Icon: CloudRain };
  }

  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(value)) {
    return { label: "Rain", Icon: CloudRain };
  }

  if ([71, 73, 75, 77, 85, 86].includes(value)) {
    return { label: "Snow", Icon: CloudSnow };
  }

  if ([95, 96, 99].includes(value)) {
    return { label: "Thunderstorm", Icon: CloudLightning };
  }

  return { label: "Weather conditions", Icon: CloudSun };
}

function formatHour(value) {
  if (!value) return "--";

  const timePart = value.split("T")[1];
  if (!timePart) return "--";

  const [hour, minute] = timePart.split(":").map(Number);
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

  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "short"
  });
}

function explainConnectionError(error, serviceName = "request") {
  if (error?.message === "Failed to fetch" || error?.name === "TypeError") {
    return "Skyweave backend se connection nahi ho pa raha. Backend terminal check karo aur confirm karo ki server localhost:5000 par running hai.";
  }

  if (error?.message) {
    return error.message;
  }

  return `${serviceName} complete nahi ho saki. Please dobara try karo.`;
}

// -----------------------------------------------------
// MAIN APPLICATION
// -----------------------------------------------------

export default function App() {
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

  // ---------------------------------------------------
  // CHECK BACKEND ON LOAD AND THEN EVERY 15 SECONDS
  // ---------------------------------------------------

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
    let isMounted = true;

    const runHealthCheck = async () => {
      try {
        await checkBackend();
        if (isMounted) setBackendStatus("online");
      } catch {
        if (isMounted) setBackendStatus("offline");
      }
    };

    runHealthCheck();

    const intervalId = window.setInterval(runHealthCheck, 15000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  // ---------------------------------------------------
  // SEARCH LOCATIONS
  // ---------------------------------------------------

  async function handleSearch(event) {
    event.preventDefault();

    const query = search.trim();

    if (query.length < 2) {
      setSearchError("Kam se kam 2 characters ka city ya location name enter karo.");
      setLocations([]);
      return;
    }

    setSearchLoading(true);
    setSearchError("");
    setLocations([]);

    try {
      const backendIsOnline = await verifyBackend();

      if (!backendIsOnline) {
        throw new Error("BACKEND_OFFLINE");
      }

      const results = await searchLocations(query);

      if (!Array.isArray(results) || results.length === 0) {
        setSearchError("Is naam se koi matching location nahi mili. Spelling check karke dobara try karo.");
      } else {
        setLocations(results);
      }
    } catch (error) {
      if (error.message === "BACKEND_OFFLINE") {
        setSearchError(
          "Backend server band hai. VS Code ke backend terminal mein npm.cmd run dev chalao."
        );
      } else {
        setSearchError(explainConnectionError(error, "Location search"));
      }
    } finally {
      setSearchLoading(false);
    }
  }

  // ---------------------------------------------------
  // SELECT LOCATION AND FETCH WEATHER
  // ---------------------------------------------------

  async function selectLocation(place) {
    setSelectedLocation(place);
    setSearch(`${place.name}${place.state ? `, ${place.state}` : ""}`);
    setLocations([]);
    setSearchError("");
    setWeatherError("");
    setWeatherLoading(true);
    setWeather(null);
    setLastUpdated("");

    try {
      const backendIsOnline = await verifyBackend();

      if (!backendIsOnline) {
        throw new Error("BACKEND_OFFLINE");
      }

      const result = await getWeatherForecast(
        place.latitude,
        place.longitude
      );

      if (!result?.data?.current || !result?.data?.daily) {
        throw new Error("Weather provider ne incomplete data return kiya. Please dobara try karo.");
      }

      setWeather(result.data);
      setLastUpdated(result.fetchedAt || new Date().toISOString());
    } catch (error) {
      if (error.message === "BACKEND_OFFLINE") {
        setWeatherError(
          "Backend server available nahi hai. Backend terminal mein npm.cmd run dev se server start karo."
        );
      } else {
        setWeatherError(explainConnectionError(error, "Weather request"));
      }
    } finally {
      setWeatherLoading(false);
    }
  }

  // ---------------------------------------------------
  // DERIVED WEATHER DATA
  // ---------------------------------------------------

  const current = weather?.current;
  const daily = weather?.daily;
  const hourly = weather?.hourly;

  const currentInfo = useMemo(
    () =>
      current
        ? getWeatherInfo(current.weather_code, current.is_day)
        : { label: "Select a location", Icon: CloudSun },
    [current]
  );

  const CurrentIcon = currentInfo.Icon;

  const startIndex = useMemo(() => {
    if (!hourly?.time?.length) return 0;

    const matchIndex = hourly.time.findIndex(
      (time) => time >= (current?.time || "")
    );

    return matchIndex < 0 ? 0 : matchIndex;
  }, [hourly, current]);

  const nextHours = hourly?.time?.slice(startIndex, startIndex + 6) || [];

  const metrics = [
    {
      title: "Feels like",
      value:
        current?.apparent_temperature != null
          ? `${Math.round(current.apparent_temperature)}°C`
          : "--°C",
      detail: "Apparent temperature",
      icon: Thermometer
    },
    {
      title: "Humidity",
      value:
        current?.relative_humidity_2m != null
          ? `${current.relative_humidity_2m}%`
          : "--%",
      detail: "Relative humidity",
      icon: Droplets
    },
    {
      title: "Wind speed",
      value:
        current?.wind_speed_10m != null
          ? `${current.wind_speed_10m} km/h`
          : "--",
      detail: "Near-surface wind",
      icon: Wind
    },
    {
      title: "Precipitation",
      value:
        current?.precipitation != null
          ? `${current.precipitation} mm`
          : "-- mm",
      detail: "Current precipitation",
      icon: Activity
    }
  ];

  const selectedModule = activePage === "Forecast Explorer"
    ? null
    : moduleDescriptions[activePage];

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <div className="app-shell">
      {/* Dynamic background follows the selected location's actual weather code. */}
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

        <p className="menu-heading">WORKSPACE</p>

        <nav className="navigation" aria-label="Main navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                type="button"
                key={item.name}
                onClick={() => setActivePage(item.name)}
                className={activePage === item.name ? "nav-item active" : "nav-item"}
                aria-current={activePage === item.name ? "page" : undefined}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <p className="menu-heading">SYSTEM</p>

          <div className="system-status">
            <span
              className={
                backendStatus === "online"
                  ? "green-dot"
                  : backendStatus === "checking"
                  ? "yellow-dot"
                  : "red-dot"
              }
            />

            {backendStatus === "online"
              ? "Backend connected"
              : backendStatus === "checking"
              ? "Checking backend"
              : "Backend offline"}
          </div>

          <p className="version">SKYWEAVE v0.2.1</p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        {/* TOPBAR */}
        <header className="topbar">
          <div className="breadcrumb">
            <span>WORKSPACE</span>
            <span>/</span>
            <strong>{activePage.toUpperCase()}</strong>
          </div>

          <div className="topbar-right">
            <span className="system-label">
              <span
                className={
                  backendStatus === "online"
                    ? "green-dot"
                    : backendStatus === "checking"
                    ? "yellow-dot"
                    : "red-dot"
                }
              />
              {backendStatus === "online"
                ? "API CONNECTED"
                : backendStatus === "checking"
                ? "CHECKING API"
                : "API OFFLINE"}
            </span>

            <button className="icon-button" type="button" aria-label="Notifications">
              <Bell size={19} />
            </button>

            <button className="icon-button" type="button" aria-label="Settings">
              <Settings size={19} />
            </button>
          </div>
        </header>

        {/* OVERVIEW PAGE */}
        {activePage === "Overview" && (
          <>
            <section className="page-intro">
              <div>
                <p className="eyebrow">WEATHER INTELLIGENCE PLATFORM</p>
                <h2>Weather, understood.</h2>
                <p className="intro-description">
                  Explore weather conditions, analyse multiple forecast
                  models and understand what might be coming next.
                </p>
              </div>

              <div className="live-badge">
                {selectedLocation ? "LOCATION SELECTED" : "SKYWEAVE"}
              </div>
            </section>

            {/* LOCATION SEARCH */}
            <section className="search-area">
              <form className="search-panel" onSubmit={handleSearch}>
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
                  aria-label="Search city, district or location"
                />

                <button type="submit" disabled={searchLoading}>
                  {searchLoading ? (
                    <RefreshCw size={17} className="spin-icon" />
                  ) : (
                    <Search size={17} />
                  )}
                  {searchLoading ? "Searching..." : "Search location"}
                </button>
              </form>

              {searchError && (
                <p className="search-error" role="alert">
                  <AlertCircle size={14} />
                  {searchError}
                </p>
              )}

              {locations.length > 0 && (
                <div className="location-results">
                  <p className="results-heading">SELECT A LOCATION</p>

                  {locations.map((place) => (
                    <button
                      className="location-result"
                      key={`${place.id}-${place.latitude}-${place.longitude}`}
                      onClick={() => selectLocation(place)}
                      type="button"
                    >
                      <MapPin size={19} />

                      <div>
                        <strong>{place.name}</strong>
                        <span>
                          {[place.state, place.country].filter(Boolean).join(", ")}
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
                  {weatherLoading ? (
                    <RefreshCw size={19} className="spin-icon" />
                  ) : (
                    <CurrentIcon size={20} />
                  )}

                  {weatherLoading
                    ? "Loading weather..."
                    : current?.apparent_temperature != null
                    ? `Feels like ${Math.round(current.apparent_temperature)}°C`
                    : "Live weather connection ready"}
                </div>
              </div>

              <div className="hero-visual">
                <CurrentIcon className="hero-cloud" size={115} strokeWidth={1.1} />
              </div>

              <span className="demo-label">
                {current ? "SOURCE: OPEN-METEO" : "LIVE DATA NOT LOADED"}
              </span>
            </section>

            {/* WEATHER METRICS */}
            <section className="metrics-grid">
              {metrics.map((item) => {
                const Icon = item.icon;

                return (
                  <article className="metric-card" key={item.title}>
                    <div className="metric-top">
                      <span>{item.title}</span>
                      <Icon size={21} />
                    </div>

                    <h3>{weatherLoading ? "--" : item.value}</h3>
                    <p>{item.detail}</p>
                  </article>
                );
              })}
            </section>

            {/* HOURLY FORECAST */}
            <section className="panel hourly-panel">
              <div className="panel-heading">
                <div>
                  <h3>Hourly forecast</h3>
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
                      <div className="hourly-card" key={time}>
                        <span>{index === 0 ? "Now" : formatHour(time)}</span>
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
                  <p>Select a location to load the hourly forecast.</p>
                </div>
              )}
            </section>

            {/* LOWER PANELS */}
            <section className="content-grid">
              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>7-day forecast</h3>
                    <p>Daily weather outlook</p>
                  </div>
                  <CalendarDays size={21} />
                </div>

                {daily?.time?.length > 0 ? (
                  <div className="daily-list">
                    {daily.time.slice(0, 7).map((date, index) => {
                      const info = getWeatherInfo(daily.weather_code?.[index]);
                      const Icon = info.Icon;

                      return (
                        <div className="daily-row" key={date}>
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
                    <p>Search and select a location to load the seven-day forecast.</p>
                  </div>
                )}
              </article>

              <article className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Weather intelligence</h3>
                    <p>Our prediction engine</p>
                  </div>
                  <BrainCircuit size={23} />
                </div>

                <div className="intelligence-item">
                  <div className="intelligence-icon">
                    <GitCompare size={19} />
                  </div>
                  <div>
                    <strong>Model comparison</strong>
                    <p>Compare multiple weather models.</p>
                  </div>
                </div>

                <div className="intelligence-item">
                  <div className="intelligence-icon">
                    <Activity size={19} />
                  </div>
                  <div>
                    <strong>Prediction confidence</strong>
                    <p>Analyse forecast uncertainty.</p>
                  </div>
                </div>

                <div className="intelligence-item">
                  <div className="intelligence-icon">
                    <ChartLine size={19} />
                  </div>
                  <div>
                    <strong>Historical verification</strong>
                    <p>Measure previous forecast accuracy.</p>
                  </div>
                </div>
              </article>
            </section>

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

        {/* FUNCTIONAL FORECAST EXPLORER */}
        {activePage === "Forecast Explorer" && (
          <ForecastExplorer
            weather={weather}
            selectedLocation={selectedLocation}
            loading={weatherLoading}
            error={weatherError}
            lastUpdated={lastUpdated}
            onGoOverview={() => setActivePage("Overview")}
            onRefresh={() => selectedLocation && selectLocation(selectedLocation)}
          />
        )}

        {/* OTHER MODULES: NAVIGATION IS ACTIVE; FEATURES WILL BE BUILT IN THEIR PHASES */}
        {selectedModule && (
          <section className="page-content-section">
            <div className="page-title">
              <p className="eyebrow">SKYWEAVE WEATHER INTELLIGENCE</p>
              <h2>{activePage}</h2>
              <p>{selectedModule.description}</p>
            </div>

            <article className="coming-soon-panel">
              <div className="coming-icon">
                <ConstructionIcon />
              </div>

              <span className="development-label">UNDER DEVELOPMENT</span>

              <h3>This module is part of the Skyweave roadmap.</h3>

              <p>
                Is section ke data integrations aur analysis features
                upcoming development phases mein implement honge.
              </p>

              <div className="planned-features">
                <h4>PLANNED CAPABILITIES</h4>

                {selectedModule.features.map((feature) => (
                  <div className="planned-feature" key={feature}>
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

function ConstructionIcon() {
  return <Settings size={28} />;
}
