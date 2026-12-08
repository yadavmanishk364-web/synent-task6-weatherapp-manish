// Weather App - uses the free Open-Meteo APIs (no API key required)
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const loadingEl = document.getElementById("loading");
const errorEl = document.getElementById("error");
const resultEl = document.getElementById("result");

// Weather code -> description and emoji (WMO codes)
const CODES = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"], 3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"], 48: ["Fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌧️"],
  61: ["Light rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "❄️"],
  80: ["Rain showers", "🌦️"], 81: ["Rain showers", "🌧️"], 82: ["Violent showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm with hail", "⛈️"], 99: ["Thunderstorm with hail", "⛈️"]
};
const describe = (code) => CODES[code] || ["Unknown", "🌡️"];

function showLoading() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");
  resultEl.classList.add("hidden");
}
function showError(message) {
  loadingEl.classList.add("hidden");
  resultEl.classList.add("hidden");
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
}
function showResult() {
  loadingEl.classList.add("hidden");
  errorEl.classList.add("hidden");
  resultEl.classList.remove("hidden");
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Server error (" + res.status + "). Please try again.");
  return res.json();
}

async function getCoordinates(city) {
  const data = await fetchJson(`${GEO_URL}?name=${encodeURIComponent(city)}&count=1`);
  if (!data.results || data.results.length === 0) {
    throw new Error(`City "${city}" not found. Check the spelling and try again.`);
  }
  const { latitude, longitude, name, country } = data.results[0];
  return { latitude, longitude, label: country ? `${name}, ${country}` : name };
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat, longitude: lon,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto", forecast_days: 5
  });
  return fetchJson(`${WEATHER_URL}?${params}`);
}

function render(label, data) {
  const c = data.current;
  const [text, emoji] = describe(c.weather_code);
  document.getElementById("place").textContent = label;
  document.getElementById("icon").textContent = emoji;
  document.getElementById("temp").textContent = Math.round(c.temperature_2m) + "°C";
  document.getElementById("condition").textContent = text;
  document.getElementById("feels").textContent = Math.round(c.apparent_temperature) + "°C";
  document.getElementById("humidity").textContent = c.relative_humidity_2m + "%";
  document.getElementById("wind").textContent = Math.round(c.wind_speed_10m) + " km/h";

  const forecastEl = document.getElementById("forecast");
  forecastEl.innerHTML = "";
  data.daily.time.forEach((date, i) => {
    const [, e] = describe(data.daily.weather_code[i]);
    const day = new Date(date).toLocaleDateString("en-US", { weekday: "short" });
    const div = document.createElement("div");
    div.className = "day";
    div.innerHTML = `<strong>${day}</strong><div class="d-icon">${e}</div>` +
      `<div>${Math.round(data.daily.temperature_2m_max[i])}° / ${Math.round(data.daily.temperature_2m_min[i])}°</div>`;
    forecastEl.appendChild(div);
  });
  showResult();
}

async function search(city) {
  showLoading();
  try {
    const place = await getCoordinates(city);
    const weather = await getWeather(place.latitude, place.longitude);
    render(place.label, weather);
    localStorage.setItem("lastCity", city);
  } catch (err) {
    const offline = err instanceof TypeError;
    showError(offline ? "Network problem. Check your internet connection." : err.message);
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = input.value.trim();
  if (city) search(city);
});

// Load last searched city on start
try {
  const last = localStorage.getItem("lastCity");
  if (last) { input.value = last; search(last); }
} catch (e) { /* localStorage unavailable */ }
