
const STORAGE_KEY = 'weatherStationCities';

function getSavedCities() {
    const saved = localStorage.getItem(STORAGE_KEY);

    return saved ? JSON.parse(saved) : [];
}

function saveCities(cities) {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(cities)
    );
}

function addCity(city) {
    const cities = getSavedCities();

    const exists = cities.some(item =>
        item.id === city.id
    );

    if (exists) {
        return false;
    }

    cities.push(city);
    saveCities(cities);

    return true;
}

function removeCity(id) {
    const cities = getSavedCities()
        .filter(city => city.id !== id);

    saveCities(cities);
}
