# Weather App

**Name:** Olutunde Solabi
**Student ID:** ALT/SOE/BAR/026/0006
**Course:** WEB 100-106

## How I built the app

I built this weather app using plain HTML, CSS, and JavaScript with the free Open-Meteo API (no API key required). The HTML provides a semantic structure with a navy navigation bar holding the app title and a search form, a teal hero section for the current conditions, a three-column stats row, and a forecast section. The CSS handles the colour scheme, a centred responsive layout, hover effects with smooth transitions, a loading state, and a media query for mobile screens. The JavaScript uses `async/await` to first convert a searched city into coordinates via the Geocoding API, then fetch the current weather and 5-day forecast from the Forecast API; it maps WMO weather codes to readable descriptions and emoji icons, updates the DOM with the current weather and forecast, and handles errors such as empty input or an unknown city with a clear on-screen message. I also added two bonus features: automatic geolocation on page load and a degree C / degree F unit toggle that re-renders the data without re-fetching.

## Run locally

Open `index.html` in any modern web browser.

## Files

- `index.html` - semantic HTML structure (search form, hero, stats, forecast).
- `styles.css` - colours, responsive layout, hover effects, transitions.
- `script.js` - API calls, DOM updates, error handling, bonus features.
