
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

async function searchCities(query) {
    if (query.trim().length < 2) {
        return [];
    }

    const url = new URL(GEOCODING_URL);

    url.search = new URLSearchParams({
        name: query,
        count: 8,
        language: 'en',
        format: 'json'
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error('City search failed');
    }

    const data = await response.json();

    return data.results || [];
}

async function getWeather(latitude, longitude) {
    const url = new URL(WEATHER_URL);

    url.search = new URLSearchParams({
        latitude,
        longitude,

        current: [
            'temperature_2m',
            'relative_humidity_2m',
            'apparent_temperature',
            'weather_code',
            'wind_speed_10m'
        ].join(','),

        daily: [
            'weather_code',
            'temperature_2m_max',
            'temperature_2m_min',
            'precipitation_probability_max'
        ].join(','),

        timezone: 'auto',
        forecast_days: 3
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error('Weather request failed');
    }

    return await response.json();
}

function getWeatherInfo(code) {

    if (code === 0) {
        return {
            description: 'SUNNY',
            icon: 'sunny.png'
        };
    }

    if ([1, 2].includes(code)) {
        return {
            description: 'PARTLY CLOUDY',
            icon: 'partly-cloudy.png'
        };
    }

    if (code === 3) {
        return {
            description: 'CLOUDY',
            icon: 'cloudy.png'
        };
    }

    if ([45, 48].includes(code)) {
        return {
            description: 'FOGGY',
            icon: 'foggy.png'
        };
    }

    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return {
            description: 'RAINY',
            icon: 'rainy.png'
        };
    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return {
            description: 'SNOWY',
            icon: 'snowy.png'
        };
    }

    if ([95, 96, 99].includes(code)) {
        return {
            description: 'ISOLATED',
            icon: 'isolated.png'
        };
    }

    return {
        description: 'CLOUDY',
        icon: 'cloudy.png'
    };
}
