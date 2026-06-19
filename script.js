const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const loadingEl = document.getElementById("loading");
const errorEl = document.getElementById("error");
const heroEl = document.getElementById("hero");
const heroIcon = document.getElementById("hero-icon");
const heroCity = document.getElementById("hero-city");
const heroTemp = document.getElementById("hero-temp");
const heroDesc = document.getElementById("hero-desc");
const statsEl = document.getElementById("stats");
const statHumidity = document.getElementById("stat-humidity");
const statWind = document.getElementById("stat-wind");
const statUv = document.getElementById("stat-uv");
const forecastEl = document.getElementById("forecast");
const forecastGrid = document.getElementById("forecast-grid");
const unitToggle = document.getElementById("unit-toggle");

// Holds the most recently fetched data so we can re-render on unit toggle
// without making another API call.
let lastWeather = null;
let useFahrenheit = false;

// Convert a Celsius value to the active unit and return a formatted string.
function formatTemp(celsius) {
	if (celsius === null || celsius === undefined) return "--";
	const value = useFahrenheit ? (celsius * 9) / 5 + 32 : celsius;
	return `${Math.round(value)}\u00B0${useFahrenheit ? "F" : "C"}`;
}

// Show or hide the "Loading..." message.
function setLoading(isLoading) {
	loadingEl.hidden = !isLoading;
}

// Display an error message and hide the weather sections.
function showError(message) {
	errorEl.textContent = message;
	errorEl.hidden = false;
	heroEl.hidden = true;
	statsEl.hidden = true;
	forecastEl.hidden = true;
}

// Clear any visible error message.
function clearError() {
	errorEl.hidden = true;
	errorEl.textContent = "";
}

// Get latitude/longitude for a city name using the Open-Meteo Geocoding API.
async function getCoordinates(city) {
	const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
	const response = await fetch(url);
	if (!response.ok) throw new Error("Failed to fetch coordinates");
	const data = await response.json();
	// No results means the city name was not recognised.
	if (!data.results || data.results.length === 0) {
		return null;
	}
	return data.results[0];
}

// Fetch current weather and 5-day forecast for the given coordinates.
async function getWeather(lat, lon) {
	const url =
		`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
		`&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
		`&daily=temperature_2m_max,temperature_2m_min,weather_code,uv_index_max&timezone=auto`;
	const response = await fetch(url);
	if (!response.ok) throw new Error("Failed to fetch weather data");
	return await response.json();
}

// Convert a WMO weather code into a readable description and emoji icon.
function getWeatherDescription(code) {
	if (code === 0) return { text: "Clear sky", icon: "\u2600" };
	if ([1, 2, 3].includes(code))
		return { text: "Partly cloudy", icon: "\u26C5" };
	if ([45, 48].includes(code)) return { text: "Foggy", icon: "\uD83C\uDF2B" };
	if ([51, 53, 55].includes(code))
		return { text: "Drizzle", icon: "\uD83C\uDF26" };
	if ([61, 63, 65].includes(code))
		return { text: "Rain", icon: "\uD83C\uDF27" };
	if ([71, 73, 75].includes(code)) return { text: "Snow", icon: "\u2744" };
	if ([80, 81, 82].includes(code))
		return { text: "Rain showers", icon: "\uD83C\uDF26" };
	if (code === 95) return { text: "Thunderstorm", icon: "\u26C8" };
	return { text: "Unknown", icon: "\u2753" };
}

// Update the hero and stats row with current weather data.
function displayCurrentWeather(data, cityName, country) {
	const current = data.current;
	const weather = getWeatherDescription(current.weather_code);

	heroIcon.textContent = weather.icon;
	heroCity.textContent = `${cityName}, ${country}`;
	heroTemp.textContent = formatTemp(current.temperature_2m);
	heroDesc.textContent = weather.text;

	statHumidity.textContent = `${current.relative_humidity_2m}%`;
	statWind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
	statUv.textContent = data.daily.uv_index_max[0];

	heroEl.hidden = false;
	statsEl.hidden = false;
}

// Build the 5-day forecast cards from the daily data.
function displayForecast(daily) {
	forecastGrid.innerHTML = "";
	for (let i = 0; i < 5; i++) {
		const weather = getWeatherDescription(daily.weather_code[i]);
		// If the day is today, show "Today" instead of the weekday name.
		const dayName =
			i === 0
				? "Today"
				: new Date(daily.time[i]).toLocaleDateString("en-US", {
					weekday: "long",
				});

		const card = document.createElement("div");
		card.className = "forecast-day";
		card.innerHTML = `
			<div class="forecast-name">${dayName}</div>
			<div class="forecast-icon">${weather.icon}</div>
			<div class="forecast-temp">
            <div class="forecast-high">${formatTemp(daily.temperature_2m_max[i])}</div>
			<div class="forecast-low">${formatTemp(daily.temperature_2m_min[i])}</div>
			</div>
		`;
		forecastGrid.appendChild(card);
	}
	forecastEl.hidden = false;
}

// Render everything from a stored weather payload (used on fetch and on unit toggle).
function render() {
	if (!lastWeather) return;
	displayCurrentWeather(
		lastWeather.data,
		lastWeather.cityName,
		lastWeather.country,
	);
	displayForecast(lastWeather.data.daily);
}

// Main flow: take a city name, fetch coordinates + weather, then display it.
async function handleSearch(city) {
	const query = city.trim();
	if (!query) {
		showError("Please enter a city name.");
		return;
	}

	clearError();
	setLoading(true);
	try {
		const place = await getCoordinates(query);
		if (!place) {
			showError(`City "${query}" not found. Please try another search.`);
			return;
		}
		const data = await getWeather(place.latitude, place.longitude);
		lastWeather = { data, cityName: place.name, country: place.country };
		render();
	} catch (err) {
		showError(
			"Something went wrong while fetching the weather. Please try again.",
		);
	} finally {
		setLoading(false);
	}
}

// Fetch weather directly from coordinates (used by geolocation).
async function loadByCoords(lat, lon) {
	clearError();
	setLoading(true);
	try {
		const data = await getWeather(lat, lon);
		const place = await getCoordinates(`${lat},${lon}`).catch(() => null);
		lastWeather = {
			data,
			cityName: place ? place.name : "Your location",
			country: place ? place.country : "",
		};
		render();
	} catch (err) {
		showError("Could not load weather for your location.");
	} finally {
		setLoading(false);
	}
}

// Search form submission triggers a search.
searchForm.addEventListener("submit", (event) => {
	event.preventDefault();
	handleSearch(searchInput.value);
});

// Unit toggle flips between Celsius and Fahrenheit and re-renders stored data.
unitToggle.addEventListener("click", () => {
	useFahrenheit = !useFahrenheit;
	unitToggle.textContent = useFahrenheit
		? "Switch to \u00B0C"
		: "Switch to \u00B0F";
	render();
});

// Bonus: on page load, try to detect the user's location and show local weather.
function initGeolocation() {
	if (!navigator.geolocation) return;
	navigator.geolocation.getCurrentPosition(
		(position) =>
			loadByCoords(position.coords.latitude, position.coords.longitude),
		// If permission is denied or unavailable, do nothing and wait for a manual search.
		() => { },
	);
}

initGeolocation();
