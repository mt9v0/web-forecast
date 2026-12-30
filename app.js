let cities = getSavedCities();
let selectedCityId = localStorage.getItem('weatherStationSelectedCity');
let currentWeather = null;
let searchResults = [];

const citySelect = document.getElementById('citySelect');
const cityInput = document.getElementById('cityInput');
const cityError = document.getElementById('cityError');
const suggestions = document.getElementById('citySuggestions');
const loadingStatus = document.getElementById('loadingStatus');

function renderCities() {
    citySelect.innerHTML = '';

    cities.forEach(city => {
        const option = document.createElement('option');

        option.value = city.id;
        option.textContent = city.name;

        citySelect.appendChild(option);
    });

    citySelect.value = selectedCityId;
}

async function selectCity(id) {
    const city = cities.find(item => item.id === id);

    if (!city) return;

    selectedCityId = id;
    localStorage.setItem('weatherStationSelectedCity', id);

    renderCities();
    await loadWeather(city);
}

async function loadWeather(city) {
    loadingStatus.textContent = 'RECEIVING WEATHER DATA...';

    try {
        const data = await getWeather(city.latitude, city.longitude);

        currentWeather = data;

        renderWeather(data, city);

        loadingStatus.textContent = 'DATA RECEIVED SUCCESSFULLY';

    } catch (error) {
        console.error(error);
        loadingStatus.textContent = 'ERROR: WEATHER DATA UNAVAILABLE';
    }
}

function renderWeather(data, city) {
    const current = data.current;
    const info = getWeatherInfo(current.weather_code);

    document.getElementById('cityName').textContent = city.name;

    document.getElementById('temperature').textContent =
        `${Math.round(current.temperature_2m)}°`;

    document.getElementById('description').textContent =
        info.description;

    document.getElementById('weatherIcon').src =
        `img/${info.icon}`;

    document.getElementById('humidity').textContent =
        `${current.relative_humidity_2m}%`;

    document.getElementById('wind').textContent =
        `${Math.round(current.wind_speed_10m)} km/h`;

    document.getElementById('feelsLike').textContent =
        `${Math.round(current.apparent_temperature)}°`;

    renderForecast(data.daily);

    document.getElementById('lastUpdate').textContent =
        `LAST UPDATE: ${new Date().toLocaleTimeString()}`;
}

function renderForecast(daily) {
    const forecast = document.getElementById('forecast');

    forecast.innerHTML = '';

    daily.time.forEach((date, index) => {
        const info = getWeatherInfo(daily.weather_code[index]);

        const day = new Date(`${date}T12:00:00`);

        const dayName = day.toLocaleDateString('en-US', {
            weekday: 'short'
        }).toUpperCase();

        const card = document.createElement('div');
        card.className = 'forecast-card';

        card.innerHTML = `
            <h3>${dayName}</h3>
            <img src="img/${info.icon}" alt="${info.description}">
            <p class="forecast-temperature">
                ${Math.round(daily.temperature_2m_max[index])}° /
                ${Math.round(daily.temperature_2m_min[index])}°
            </p>
            <p>${info.description}</p>
        `;

        forecast.appendChild(card);
    });
}
let searchTimer;

cityInput.addEventListener('input', () => {
    clearTimeout(searchTimer);

    cityError.textContent = '';

    const query = cityInput.value.trim();

    if (query.length < 2) {
        suggestions.innerHTML = '';
        return;
    }

    searchTimer = setTimeout(async () => {
        try {
            searchResults = await searchCities(query);

            suggestions.innerHTML = '';

            searchResults.forEach(city => {
                const option = document.createElement('option');

                option.value = formatCityName(city);

                suggestions.appendChild(option);
            });

        } catch (error) {
            cityError.textContent = 'CITY SEARCH UNAVAILABLE';
        }
    }, 350);
});

function formatCityName(city) {
    return [
        city.name,
        city.admin1,
        city.country
    ].filter(Boolean).join(', ');
}
async function addNewCity() {
    const query = cityInput.value.trim();

    if (!query) {
        cityError.textContent = 'ENTER A CITY NAME';
        return;
    }

    try {
        let matches = searchResults;

        if (!matches.some(city =>
            formatCityName(city).toLowerCase() === query.toLowerCase()
        )) {
            matches = await searchCities(query);
        }

        const selected = matches.find(city =>
            formatCityName(city).toLowerCase() === query.toLowerCase()
        );

        if (!selected) {
            cityError.textContent = 'CITY NOT FOUND. SELECT A SUGGESTION.';
            return;
        }

        const newCity = {
            id: `geo-${selected.id}`,
            name: formatCityName(selected),
            latitude: selected.latitude,
            longitude: selected.longitude
        };

        const exists = cities.some(city => city.id === newCity.id);

        if (exists) {
            cityError.textContent = 'CITY ALREADY ADDED';
            return;
        }

        cities.push(newCity);
        saveCities(cities);

        cityInput.value = '';
        suggestions.innerHTML = '';
        cityError.textContent = '';

        selectedCityId = newCity.id;
        renderCities();

        await selectCity(newCity.id);

    } catch (error) {
        cityError.textContent = 'UNABLE TO FIND CITY';
    }
}

function requestLocation() {
    if (!navigator.geolocation) {
        loadingStatus.textContent = 'GEOLOCATION NOT SUPPORTED. ENTER CITY.';
        return;
    }

    loadingStatus.textContent = 'DETECTING LOCATION...';

    navigator.geolocation.getCurrentPosition(
        async position => {
            const location = {
                id: 'current-location',
                name: 'CURRENT LOCATION',
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            };

            const existingIndex = cities.findIndex(
                city => city.id === location.id
            );

            if (existingIndex >= 0) {
                cities[existingIndex] = location;
            } else {
                cities.unshift(location);
            }

            saveCities(cities);

            selectedCityId = location.id;
            renderCities();

            await selectCity(location.id);
        },

        error => {
            console.warn('Geolocation error:', error);

            loadingStatus.textContent =
                'LOCATION UNAVAILABLE. PLEASE ENTER A CITY.';
        },

        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
        }
    );
}

document.getElementById('goBtn')
    .addEventListener('click', addNewCity);

document.getElementById('addCityBtn')
    .addEventListener('click', () => cityInput.focus());

document.getElementById('locationBtn')
    .addEventListener('click', requestLocation);

citySelect.addEventListener('change', event => {
    selectCity(event.target.value);
});

document.getElementById('refreshBtn')
    .addEventListener('click', () => {
        const city = cities.find(item => item.id === selectedCityId);

        if (city) {
            loadWeather(city);
        }
    });

document.getElementById('resetBtn')
    .addEventListener('click', () => {
        cityInput.value = '';
        cityError.textContent = '';

        if (cities.length > 0) {
            selectCity(cities[0].id);
        }
    });

function updateClock() {
    const now = new Date();

    document.getElementById('clock').textContent =
        now.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

    document.getElementById('date').textContent =
        now.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        }).toUpperCase();
}

updateClock();
setInterval(updateClock, 1000);

async function initApp() {
    if (cities.length > 0) {
        const city = cities.find(item => item.id === selectedCityId)
            || cities[0];

        await selectCity(city.id);
    } else {
        requestLocation();
    }
}

initApp();

