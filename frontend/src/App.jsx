
import WeatherBackground from "./components/WeatherBackground";

import { useEffect, useState } from "react";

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
  RefreshCw
} from "lucide-react";

import {
  checkBackend,
  searchLocations,
  getWeatherForecast
} from "./services/weatherApi";

import "./App.css";

// SIDEBAR NAVIGATION
const menuItems = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Forecast Explorer", icon: CalendarDays },
  { name: "Model Comparison", icon: GitCompare },
  { name: "Weather Maps", icon: Map },
  { name: "Alerts & Risks", icon: ShieldAlert },
  { name: "Historical Analytics", icon: ChartLine },
  { name: "AI Insights", icon: BrainCircuit }
];

// WEATHER CODE INTERPRETATION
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
    label: "Weather data available",
    Icon: CloudSun
  };
}

// FORMAT TIME
function formatHour(value) {
  if (!value) return "--";

  const time = value.split("T")[1];

  if (!time) return "--";

  const [hour, minute] = time.split(":").map(Number);

  const date = new Date();
  date.setHours(hour, minute, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    hour12: true
  });
}

// FORMAT DAY
function formatDay(value, index) {
  if (index === 0) return "Today";

  return new Date(`${value}T12:00:00`).toLocaleDateString(
    "en-IN",
    { weekday: "short" }
  );
}

// MAIN APPLICATION
function App() {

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

  // CHECK BACKEND CONNECTION
  useEffect(() => {
    let active = true;

    checkBackend()
      .then(() => {
        if (active) setBackendStatus("online");
      })
      .catch(() => {
        if (active) setBackendStatus("offline");
      });

    return () => {
      active = false;
    };
  }, []);

  // SEARCH LOCATIONS
  async function handleSearch(event) {
    event.preventDefault();

    if (search.trim().length < 2) {
      setSearchError("Please enter at least 2 characters.");
      return;
    }

    setSearchLoading(true);
    setSearchError("");
    setLocations([]);

    try {
      const results = await searchLocations(search);

      if (results.length === 0) {
        setSearchError("No matching locations found.");
      } else {
        setLocations(results);
      }

    } catch (error) {
      setSearchError(error.message);
    } finally {
      setSearchLoading(false);
    }
  }

  // SELECT LOCATION AND FETCH WEATHER
  async function selectLocation(place) {
    setSelectedLocation(place);

    setSearch(
      `${place.name}${place.admin1 ? ", " + place.admin1 : ""}`
    );

    setLocations([]);
    setSearchError("");
    setWeatherError("");

    setWeatherLoading(true);
    setWeather(null);
    setLastUpdated("");

    try {
      const result = await getWeatherForecast(
        place.latitude,
        place.longitude
      );

      if (!result.data?.current || !result.data?.daily) {
        throw new Error("Weather data is incomplete.");
      }

      setWeather(result.data);
      setLastUpdated(result.fetchedAt || new Date().toISOString());

    } catch (error) {
      setWeatherError(error.message);
    } finally {
      setWeatherLoading(false);
    }
  }

  // WEATHER DATA
  const current = weather?.current;
  const daily = weather?.daily;
  const hourly = weather?.hourly;

  // CURRENT WEATHER INFORMATION
  const currentInfo = current
    ? getWeatherInfo(current.weather_code, current.is_day)
    : { label: "Select a location", Icon: CloudSun };

  const CurrentIcon = currentInfo.Icon;

  // GET NEXT SIX HOURLY FORECASTS
  const matchingIndex =
    hourly?.time?.findIndex(
      (time) => time >= (current?.time || "")
    ) ?? 0;

  const startIndex = matchingIndex < 0 ? 0 : matchingIndex;

  const nextHours =
    hourly?.time?.slice(startIndex, startIndex + 6) || [];

  // WEATHER METRICS
  const metrics = [
    {
      title: "Feels Like",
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
      title: "Wind Speed",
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

  return (
    <div className="app-shell">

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
                key={item.name}
                onClick={() => setActivePage(item.name)}
                className={
                  activePage === item.name
                    ? "nav-item active"
                    : "nav-item"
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
              ? "Checking Server"
              : "Backend Offline"}

          </div>

          <p className="version">
            SKYWEAVE v0.2.0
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
                : "CONNECTING TO API"}
            </span>

            <button
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </button>

            <button
              className="icon-button"
              aria-label="Settings"
            >
              <Settings size={19} />
            </button>

          </div>

        </header>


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


        {/* LOCATION SEARCH */}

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
              }}
              placeholder="Search city, district or location..."
            />

            <button
              type="submit"
              disabled={searchLoading}
            >

              {searchLoading
                ? <RefreshCw size={17} className="spin-icon" />
                : <Search size={17} />}

              {searchLoading ? "Searching..." : "Search Location"}

            </button>

          </form>


          {/* SEARCH RESULTS */}

          {locations.length > 0 && (

            <div className="location-results">

              <p className="results-heading">
                SELECT A LOCATION
              </p>

              {locations.map((place) => (

                <button
                  className="location-result"
                  key={place.id}
                  onClick={() => selectLocation(place)}
                  type="button"
                >

                  <MapPin size={19} />

                  <div>
                    <strong>{place.name}</strong>

                    <span>
                      {[place.admin1, place.country]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>

                  <ArrowUpRight size={17} />

                </button>

              ))}

            </div>
          )}

          {searchError && (
            <p className="search-error">
              {searchError}
            </p>
          )}

        </section>


        {/* WEATHER ERROR */}

        {weatherError && (
          <div className="weather-error">
            {weatherError}
          </div>
        )}


        {/* WEATHER HERO */}

        <section className="weather-hero">

          <div className="hero-content">

            <p className="hero-label">
              <MapPin size={15} />
              CURRENT WEATHER
            </p>

            <h3>
              {selectedLocation
                ? `${selectedLocation.name}, ${selectedLocation.admin1 || selectedLocation.country}`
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
                : current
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
              ? `SOURCE: OPEN-METEO`
              : "LIVE DATA NOT LOADED"}

          </span>

        </section>


        {/* METRIC CARDS */}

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

                <p>
                  {item.detail}
                </p>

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

            <ClockIcon />

          </div>

          {nextHours.length > 0 ? (

            <div className="hourly-strip">

              {nextHours.map((time, index) => {

                const actualIndex = startIndex + index;

                const info = getWeatherInfo(
                  hourly.weather_code[actualIndex],
                  1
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
                      {Math.round(
                        hourly.temperature_2m[actualIndex]
                      )}°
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

              <ClockIcon size={30} />

              <h4>Hourly data not available</h4>

              <p>Select a location to load the hourly forecast.</p>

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
                    daily.weather_code[index]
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
                        {Math.round(daily.temperature_2m_max[index])}°
                        <span>
                          / {Math.round(daily.temperature_2m_min[index])}°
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

                <p>Search and select a location to load seven-day predictions.</p>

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

          <span>
            © 2026 SKYWEAVE
          </span>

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

      </main>

    </div>
  );
}

// SMALL CLOCK ICON COMPONENT
function ClockIcon() {
  return <Activity size={21} />;
}

export default App;
