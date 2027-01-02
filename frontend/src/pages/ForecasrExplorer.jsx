
import { useMemo, useState } from "react";

import {
  Activity,
  ArrowLeft,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  RefreshCw,
  Sunrise,
  Sunset,
  Thermometer,
  Umbrella,
  Wind,
  Sun,
  Gauge,
  CalendarDays,
  Clock3,
  MapPin,
  AlertCircle
} from "lucide-react";

function weatherInfo(code, isDay = 1) {
  const value = Number(code);

  if (value === 0) return { label: "Clear sky", Icon: isDay ? Sun : Cloud };
  if (value === 1) return { label: "Mainly clear", Icon: isDay ? CloudSun : Cloud };
  if (value === 2) return { label: "Partly cloudy", Icon: CloudSun };
  if (value === 3) return { label: "Overcast", Icon: Cloud };
  if ([45, 48].includes(value)) return { label: "Fog", Icon: CloudFog };
  if ([51, 53, 55, 56, 57].includes(value)) return { label: "Drizzle", Icon: CloudDrizzle };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(value)) return { label: "Rain", Icon: CloudRain };
  if ([71, 73, 75, 77, 85, 86].includes(value)) return { label: "Snow", Icon: CloudSnow };
  if ([95, 96, 99].includes(value)) return { label: "Thunderstorm", Icon: CloudLightning };
  return { label: "Weather data", Icon: CloudSun };
}

function formatHour(value) {
  if (!value) return "—";
  const timePart = value.split("T")[1];
  if (!timePart) return "—";
  const [hour, minute = "00"] = timePart.split(":");
  const date = new Date();
  date.setHours(Number(hour), Number(minute), 0, 0);
  return date.toLocaleTimeString("en-IN", { hour: "numeric", hour12: true });
}

function formatDay(value, index) {
  if (index === 0) return "Today";
  if (!value) return "—";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
}

function formatClock(value) {
  if (!value) return "—";
  const timePart = value.split("T")[1];
  if (!timePart) return "—";
  const [hour, minute = "00"] = timePart.split(":");
  const date = new Date();
  date.setHours(Number(hour), Number(minute), 0, 0);
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
}

function numberOrNull(value) {
  const number = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(number)
    ? null
    : number;
}

function TemperatureChart({ times, temperatures }) {
  const points = temperatures
    .map((temperature, index) => ({
      temperature: numberOrNull(temperature),
      time: times[index],
      index
    }))
    .filter((item) => item.temperature !== null);

  if (points.length < 2) {
    return (
      <div className="forecast-empty-inline">
        Temperature trend is not available for this period.
      </div>
    );
  }

  const minimum = Math.floor(Math.min(...points.map((p) => p.temperature)) - 1);
  const maximum = Math.ceil(Math.max(...points.map((p) => p.temperature)) + 1);
  const range = Math.max(1, maximum - minimum);
  const chartWidth = 760;
  const chartHeight = 218;
  const left = 42;
  const right = 18;
  const top = 18;
  const bottom = 34;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;

  const mapped = points.map((point, index) => ({
    ...point,
    x: left + (index / (points.length - 1)) * plotWidth,
    y: top + ((maximum - point.temperature) / range) * plotHeight
  }));

  const linePoints = mapped.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPath = `M ${mapped[0].x} ${chartHeight - bottom} L ${mapped.map((p) => `${p.x} ${p.y}`).join(" L ")} L ${mapped[mapped.length - 1].x} ${chartHeight - bottom} Z`;
  const tickValues = Array.from({ length: 5 }, (_, i) => maximum - (range * i) / 4);
  const labelIndexes = [0, Math.floor((points.length - 1) / 3), Math.floor(((points.length - 1) * 2) / 3), points.length - 1];

  return (
    <div className="forecast-chart-wrap">
      <svg
        className="forecast-temperature-chart"
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        role="img"
        aria-label="Hourly temperature trend chart in degrees Celsius"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="forecast-temperature-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#79A9C1" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#79A9C1" stopOpacity="0.015" />
          </linearGradient>
        </defs>

        {tickValues.map((tick, index) => {
          const y = top + (index / 4) * plotHeight;
          return (
            <g key={`tick-${index}`}>
              <line x1={left} y1={y} x2={chartWidth - right} y2={y} stroke="#E8EEF0" strokeDasharray="4 5" />
              <text x="4" y={y + 4} fill="#71818A" fontSize="11">{Math.round(tick)}°</text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#forecast-temperature-fill)" />
        <polyline points={linePoints} fill="none" stroke="#5D91AA" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

        {mapped.map((point, index) => (
          <circle
            key={`${point.time}-${index}`}
            cx={point.x}
            cy={point.y}
            r={index === 0 || index === mapped.length - 1 ? 4.5 : 2.5}
            fill="#FFFFFF"
            stroke="#5D91AA"
            strokeWidth="2"
          >
            <title>{`${formatHour(point.time)}: ${Math.round(point.temperature)}°C`}</title>
          </circle>
        ))}

        {labelIndexes.map((pointIndex, index) => {
          const point = mapped[pointIndex];
          return (
            <text
              key={`label-${index}`}
              x={point.x}
              y={chartHeight - 8}
              textAnchor={index === 0 ? "start" : index === labelIndexes.length - 1 ? "end" : "middle"}
              fill="#71818A"
              fontSize="11"
            >
              {formatHour(point.time)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function RainProbabilityChart({ times, probabilities }) {
  const data = times
    .map((time, index) => ({ time, value: numberOrNull(probabilities[index]), index }))
    .filter((item) => item.value !== null)
    .filter((item) => item.index % 2 === 0);

  if (!data.length) {
    return <div className="forecast-empty-inline">Rain probability data is not available.</div>;
  }

  return (
    <div className="forecast-rain-chart" aria-label="Rain probability by hour">
      {data.map((item) => (
        <div className="forecast-rain-column" key={`${item.time}-${item.index}`} title={`${formatHour(item.time)}: ${Math.round(item.value)}%`}>
          <strong>{Math.round(item.value)}%</strong>
          <div className="forecast-rain-track">
            <span style={{ height: `${Math.max(item.value > 0 ? 4 : 0, item.value)}%` }} />
          </div>
          <small>{formatHour(item.time)}</small>
        </div>
      ))}
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, detail, tone = "blue" }) {
  return (
    <article className={`forecast-metric forecast-metric--${tone}`}>
      <div className="forecast-metric-top">
        <span>{label}</span>
        <Icon size={19} />
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

export default function ForecastExplorer({
  weather,
  selectedLocation,
  loading = false,
  error = "",
  lastUpdated = "",
  onGoOverview,
  onRefresh
}) {
  const [period, setPeriod] = useState("24h");

  const hourly = weather?.hourly;
  const daily = weather?.daily;
  const current = weather?.current;

  const startIndex = useMemo(() => {
    if (!hourly?.time?.length) return 0;
    const currentTime = current?.time || "";
    const found = hourly.time.findIndex((time) => time >= currentTime);
    return found < 0 ? 0 : found;
  }, [hourly, current]);

  const hourCount = period === "24h" ? 24 : 48;
  const visibleTimes = hourly?.time?.slice(startIndex, startIndex + hourCount) || [];
  const visibleTemperatures = hourly?.temperature_2m?.slice(startIndex, startIndex + hourCount) || [];
  const visibleRainProbabilities = hourly?.precipitation_probability?.slice(startIndex, startIndex + 24) || [];
  const visibleRainTimes = hourly?.time?.slice(startIndex, startIndex + 24) || [];

  const todayMax = numberOrNull(daily?.temperature_2m_max?.[0]);
  const todayMin = numberOrNull(daily?.temperature_2m_min?.[0]);
  const todayRain = numberOrNull(daily?.precipitation_probability_max?.[0]);
  const todayUV = numberOrNull(daily?.uv_index_max?.[0]);
  const todayRainfall = numberOrNull(daily?.precipitation_sum?.[0]);

  const averageWind = (() => {
    const values = hourly?.wind_speed_10m?.slice(startIndex, startIndex + 24)
      ?.map(numberOrNull)
      .filter((value) => value !== null) || [];
    if (!values.length) return null;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  })();

  if (!selectedLocation) {
    return (
      <section className="forecast-page">
        <div className="forecast-page-heading">
          <div>
            <p className="eyebrow">WEATHER OUTLOOK & ANALYSIS</p>
            <h2>Forecast Explorer</h2>
            <p>Hourly patterns, daily outlook and weather details in one place.</p>
          </div>
        </div>
        <div className="forecast-empty-state">
          <div className="forecast-empty-icon"><MapPin size={27} /></div>
          <h3>Select a location to explore its forecast</h3>
          <p>Go to Overview, search for a city and select a result. Forecast Explorer will automatically use that location.</p>
          <button type="button" className="forecast-primary-button" onClick={onGoOverview}>
            <ArrowLeft size={16} /> Go to Overview
          </button>
        </div>
      </section>
    );
  }

  if (loading && !weather) {
    return (
      <section className="forecast-page">
        <div className="forecast-page-heading">
          <div>
            <p className="eyebrow">WEATHER OUTLOOK & ANALYSIS</p>
            <h2>Forecast Explorer</h2>
            <p>Loading forecast for {selectedLocation.name}...</p>
          </div>
        </div>
        <div className="forecast-empty-state">
          <RefreshCw className="forecast-loading-icon" size={28} />
          <h3>Fetching forecast data</h3>
          <p>Skyweave is requesting the latest hourly and daily weather data.</p>
        </div>
      </section>
    );
  }

  if (!weather?.hourly || !weather?.daily) {
    return (
      <section className="forecast-page">
        <div className="forecast-page-heading">
          <div>
            <p className="eyebrow">WEATHER OUTLOOK & ANALYSIS</p>
            <h2>Forecast Explorer</h2>
            <p>{selectedLocation.name}{selectedLocation.state ? `, ${selectedLocation.state}` : ""}</p>
          </div>
        </div>
        <div className="forecast-empty-state">
          <AlertCircle size={28} />
          <h3>Forecast data is not available yet</h3>
          <p>{error || "Return to Overview and select the location again to reload its forecast."}</p>
          <button type="button" className="forecast-primary-button" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={16} /> Try again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="forecast-page">
      <div className="forecast-page-heading">
        <div>
          <p className="eyebrow">WEATHER OUTLOOK & ANALYSIS</p>
          <h2>Forecast Explorer</h2>
          <p>Explore upcoming conditions and understand how the weather may change.</p>
        </div>

        <div className="forecast-heading-actions">
          <div className="forecast-location-chip">
            <MapPin size={15} />
            <span>{selectedLocation.name}{selectedLocation.state ? `, ${selectedLocation.state}` : ""}</span>
          </div>
          <button type="button" className="forecast-refresh-button" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={15} className={loading ? "forecast-loading-icon" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="forecast-inline-error"><AlertCircle size={16} />{error}</div>
      )}

      <div className="forecast-summary-grid">
        <MetricCard icon={Thermometer} label="Today's high / low" value={`${todayMax === null ? "—" : `${Math.round(todayMax)}°`} / ${todayMin === null ? "—" : `${Math.round(todayMin)}°`}`} detail="Temperature range" tone="blue" />
        <MetricCard icon={Umbrella} label="Rain probability" value={todayRain === null ? "—" : `${Math.round(todayRain)}%`} detail="Maximum chance today" tone="rain" />
        <MetricCard icon={Droplets} label="Expected rainfall" value={todayRainfall === null ? "—" : `${todayRainfall.toFixed(1)} mm`} detail="Today's precipitation" tone="mint" />
        <MetricCard icon={Gauge} label="UV index" value={todayUV === null ? "—" : todayUV.toFixed(1)} detail="Daily maximum" tone="gold" />
      </div>

      <section className="forecast-panel forecast-hourly-panel">
        <div className="forecast-section-heading">
          <div>
            <span className="forecast-kicker">SHORT-RANGE OUTLOOK</span>
            <h3>Hourly forecast</h3>
            <p>Temperature and conditions throughout the day.</p>
          </div>
          <div className="forecast-period-switch" role="group" aria-label="Hourly forecast period">
            <button type="button" className={period === "24h" ? "active" : ""} onClick={() => setPeriod("24h")}>24 hours</button>
            <button type="button" className={period === "48h" ? "active" : ""} onClick={() => setPeriod("48h")}>48 hours</button>
          </div>
        </div>

        <div className="forecast-hourly-scroll">
          {visibleTimes.map((time, index) => {
            const dataIndex = startIndex + index;
            const info = weatherInfo(hourly.weather_code?.[dataIndex], 1);
            const Icon = info.Icon;
            const temperature = numberOrNull(visibleTemperatures[index]);
            const rainChance = numberOrNull(hourly.precipitation_probability?.[dataIndex]);
            return (
              <article className="forecast-hour-card" key={`${time}-${index}`}>
                <span className="forecast-hour-time">{index === 0 ? "Now" : formatHour(time)}</span>
                <Icon size={23} />
                <strong>{temperature === null ? "—" : `${Math.round(temperature)}°`}</strong>
                <small>{rainChance === null ? "—" : `${Math.round(rainChance)}% rain`}</small>
              </article>
            );
          })}
        </div>
      </section>

      <div className="forecast-analysis-grid">
        <section className="forecast-panel">
          <div className="forecast-section-heading">
            <div>
              <span className="forecast-kicker">TEMPERATURE</span>
              <h3>Temperature trend</h3>
              <p>Hourly forecast in degrees Celsius.</p>
            </div>
            <div className="forecast-chart-unit">°C</div>
          </div>
          <TemperatureChart times={visibleTimes.slice(0, 24)} temperatures={visibleTemperatures.slice(0, 24)} />
        </section>

        <section className="forecast-panel">
          <div className="forecast-section-heading">
            <div>
              <span className="forecast-kicker">PRECIPITATION</span>
              <h3>Rain probability</h3>
              <p>Chance of precipitation over the next 24 hours.</p>
            </div>
            <div className="forecast-chart-icon"><CloudRain size={20} /></div>
          </div>
          <RainProbabilityChart times={visibleRainTimes} probabilities={visibleRainProbabilities} />
        </section>
      </div>

      <section className="forecast-panel forecast-daily-panel">
        <div className="forecast-section-heading">
          <div>
            <span className="forecast-kicker">EXTENDED OUTLOOK</span>
            <h3>7-day forecast</h3>
            <p>Daily conditions, temperature range and precipitation outlook.</p>
          </div>
          <CalendarDays size={22} className="forecast-heading-icon" />
        </div>

        <div className="forecast-daily-table-wrap">
          <table className="forecast-daily-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Conditions</th>
                <th>Rain chance</th>
                <th>Rainfall</th>
                <th>Temperature</th>
              </tr>
            </thead>
            <tbody>
              {daily.time.slice(0, 7).map((date, index) => {
                const info = weatherInfo(daily.weather_code?.[index]);
                const Icon = info.Icon;
                const max = numberOrNull(daily.temperature_2m_max?.[index]);
                const min = numberOrNull(daily.temperature_2m_min?.[index]);
                const rain = numberOrNull(daily.precipitation_probability_max?.[index]);
                const rainfall = numberOrNull(daily.precipitation_sum?.[index]);
                return (
                  <tr key={date}>
                    <td className="forecast-day-name">{formatDay(date, index)}</td>
                    <td><span className="forecast-condition-cell"><Icon size={19} />{info.label}</span></td>
                    <td><span className="forecast-rain-chance">{rain === null ? "—" : `${Math.round(rain)}%`}</span></td>
                    <td>{rainfall === null ? "—" : `${rainfall.toFixed(1)} mm`}</td>
                    <td className="forecast-temperature-range"><strong>{max === null ? "—" : `${Math.round(max)}°`}</strong><span>{min === null ? "—" : `${Math.round(min)}°`}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="forecast-detail-grid">
        <MetricCard icon={Wind} label="Average wind" value={averageWind === null ? "—" : `${averageWind.toFixed(1)} km/h`} detail="Next 24 hours" tone="blue" />
        <MetricCard icon={Sunrise} label="Sunrise" value={formatClock(daily.sunrise?.[0])} detail="Local time" tone="gold" />
        <MetricCard icon={Sunset} label="Sunset" value={formatClock(daily.sunset?.[0])} detail="Local time" tone="mint" />
        <MetricCard icon={Activity} label="Data coverage" value={`${daily.time.slice(0, 7).length} days`} detail="Available forecast" tone="rain" />
      </div>

      <footer className="forecast-footer">
        <span>Source: Open-Meteo forecast API</span>
        <span>{lastUpdated ? `Updated ${new Date(lastUpdated).toLocaleString("en-IN")}` : "Forecast loaded for selected location"}</span>
        <span>Times are shown in the selected location's forecast timezone.</span>
      </footer>
    </section>
  );
}
