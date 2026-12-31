
const rainDrops = Array.from({ length: 38 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  delay: `${-((i * 7) % 20) / 3}s`,
  duration: `${0.8 + (i % 5) * 0.16}s`,
  opacity: 0.22 + (i % 4) * 0.09
}));

const snowFlakes = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  left: `${(i * 41) % 100}%`,
  delay: `${-((i * 5) % 18) / 2}s`,
  duration: `${6 + (i % 6) * 2}s`,
  size: `${3 + (i % 4) * 2}px`
}));

function getWeatherScene(code, isDay) {
  if (code == null) return "neutral";

  const value = Number(code);

  if (value === 0) return isDay ? "sunny" : "night";

  if ([1, 2].includes(value)) {
    return isDay ? "partly-cloudy" : "cloudy";
  }

  if (value === 3) return "cloudy";

  if ([45, 48].includes(value)) return "fog";

  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(value)) {
    return "rain";
  }

  if ([71, 73, 75, 77, 85, 86].includes(value)) {
    return "snow";
  }

  if ([95, 96, 99].includes(value)) {
    return "storm";
  }

  return "cloudy";
}

export default function WeatherBackground({
  weatherCode,
  isDay = 1
}) {
  const scene = getWeatherScene(weatherCode, Number(isDay));

  const showSun = ["sunny", "partly-cloudy"].includes(scene);

  const showClouds = [
    "partly-cloudy",
    "cloudy",
    "rain",
    "storm",
    "fog"
  ].includes(scene);

  const showRain = ["rain", "storm"].includes(scene);

  return (
    <div
      className={`weather-scene weather-scene--${scene}`}
      aria-hidden="true"
    >

      <div className="weather-scene__ambient" />

      {/* SUN AND RAYS */}

      {showSun && (
        <div className="weather-scene__sun-wrap">

          <div className="weather-scene__sun-rays" />

          <div className="weather-scene__sun-disc" />

        </div>
      )}

      {/* MOVING CLOUDS */}

      {showClouds && (
        <div className="weather-scene__cloud-layer">

          <div className="weather-scene__cloud cloud-one" />

          <div className="weather-scene__cloud cloud-two" />

          <div className="weather-scene__cloud cloud-three" />

        </div>
      )}

      {/* RAIN */}

      {showRain && (
        <div className="weather-scene__rain">

          {rainDrops.map((drop) => (
            <span
              key={drop.id}
              className="weather-scene__rain-drop"
              style={{
                left: drop.left,
                animationDelay: drop.delay,
                animationDuration: drop.duration,
                opacity: drop.opacity
              }}
            />
          ))}

        </div>
      )}

      {/* SNOW */}

      {scene === "snow" && (
        <div className="weather-scene__snow">

          {snowFlakes.map((flake) => (
            <span
              key={flake.id}
              className="weather-scene__snowflake"
              style={{
                left: flake.left,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                width: flake.size,
                height: flake.size
              }}
            />
          ))}

        </div>
      )}

      {/* FOG */}

      {scene === "fog" && (
        <div className="weather-scene__fog">

          <div className="weather-scene__mist mist-one" />

          <div className="weather-scene__mist mist-two" />

          <div className="weather-scene__mist mist-three" />

        </div>
      )}

      {/* THUNDERSTORM LIGHT */}

      {scene === "storm" && (
        <div className="weather-scene__storm-flash" />
      )}

    </div>
  );
}
