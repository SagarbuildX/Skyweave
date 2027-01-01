
const rainParticles = Array.from({ length: 90 }, (_, i) => ({
  id: i,
  left: `${(i * 37.71) % 100}%`,
  delay: `${-((i * 13) % 90) / 10}s`,
  duration: `${0.65 + (i % 7) * 0.13}s`,
  height: `${16 + (i % 5) * 7}px`,
  opacity: 0.35 + (i % 5) * 0.10,
  angle: `${7 + (i % 6)}deg`
}));

const snowParticles = Array.from({ length: 35 }, (_, i) => ({
  id: i,
  left: `${(i * 41.3) % 100}%`,
  delay: `${-((i * 7) % 80) / 5}s`,
  duration: `${7 + (i % 6) * 2}s`,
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

  if ([51, 53, 55, 56, 57].includes(value)) {
    return "drizzle";
  }

  if ([61, 63, 66, 80, 81].includes(value)) {
    return "rain";
  }

  if ([65, 67, 82].includes(value)) {
    return "heavy-rain";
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
  const scene = getWeatherScene(
    weatherCode,
    Number(isDay)
  );

  const showSun = [
    "sunny",
    "partly-cloudy"
  ].includes(scene);

  const showClouds = [
    "partly-cloudy",
    "cloudy",
    "drizzle",
    "rain",
    "heavy-rain",
    "storm",
    "fog"
  ].includes(scene);

  const rainCount = {
    drizzle: 25,
    rain: 60,
    "heavy-rain": 90,
    storm: 90
  }[scene] || 0;

  const showSnow = scene === "snow";

  return (
    <div
      className={`weather-scene weather-scene--${scene}`}
      aria-hidden="true"
    >

      {/* ATMOSPHERIC LIGHT */}

      <div className="weather-scene__ambient" />

      {/* SUN AND ROTATING RAYS */}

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

          <div className="weather-scene__cloud cloud-four" />

        </div>
      )}

      {/* CONTINUOUS RAIN */}

      {rainCount > 0 && (
        <div className="weather-scene__rain">

          {rainParticles.slice(0, rainCount).map((drop) => (
            <span
              key={drop.id}
              className="weather-scene__rain-drop"
              style={{
                "--drop-left": drop.left,
                "--drop-delay": drop.delay,
                "--drop-duration": drop.duration,
                "--drop-height": drop.height,
                "--drop-opacity": drop.opacity,
                "--drop-angle": drop.angle
              }}
            />
          ))}

        </div>
      )}

      {/* CONTINUOUS SNOWFALL */}

      {showSnow && (
        <div className="weather-scene__snow">

          {snowParticles.map((flake) => (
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

      {/* MOVING FOG */}

      {scene === "fog" && (
        <div className="weather-scene__fog">

          <div className="weather-scene__mist mist-one" />
          <div className="weather-scene__mist mist-two" />
          <div className="weather-scene__mist mist-three" />

        </div>
      )}

      {/* SUBTLE LIGHTNING */}

      {scene === "storm" && (
        <div className="weather-scene__storm-flash" />
      )}

    </div>
  );
}
