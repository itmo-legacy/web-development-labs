// 0. LocalStorage
function saveCities() {
    const data = cities.map(city => ({
        name: city.name,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude,
        timezone: city.timezone,
        isCurrentLocation: city.isCurrentLocation
    }));
    localStorage.setItem("weatherCities", JSON.stringify(data));
}
function restoreCities() {
    const saved = localStorage.getItem("weatherCities");
    if (!saved) return false;
    try {
        const data = JSON.parse(saved);

        if (!Array.isArray(data) || data.length === 0) { return false; }
        cities = data.map(city => ({
            ...city,
            weather: null,
            loading: false,
            weatherError: null,
            locationLoading: false,
            locationError: null
        }));
        renderCities();

        const currentCity = cities.find(city => city.isCurrentLocation);
        cities.filter(city => !city.isCurrentLocation).forEach(city => loadWeather(city));
        if (currentCity) { getCurrentLocation(); }
        return true;

    } catch (err) {
        console.error("Ошибка восстановления:", err);
        localStorage.removeItem("weatherCities");
        return false;
    }
}



// 1. Сurrent location
// 1.1 Get location
function getCurrentLocation() {
    if (!navigator.geolocation) {
        error.textContent = "Браузер не поддерживает геолокацию. Введите город вручную.";
        return;
    }
    navigator.geolocation.getCurrentPosition(
        position => {
            const { latitude, longitude } = position.coords;
            let city = cities.find(city => city.isCurrentLocation);
            if (city) {
                city.latitude = position.coords.latitude;
                city.longitude = position.coords.longitude;
                city.timezone = "auto";
            } else {
                city = {
                    name: "",
                    country: "",
                    latitude,
                    longitude,
                    timezone: "auto",
                    isCurrentLocation: true,
                };
                cities.push(city);
            }
            city.locationLoading = true;
            city.locationError = null;
            saveCities();
            renderCities();
            loadWeather(city);
            getLocationName(city);
        },
        geoError => {
            const city = cities.find(city => city.isCurrentLocation);
            if (city) {
                error.textContent = "Не удалось обновить местоположение. Используем последние координаты.";
                loadWeather(city);
                return;
            }
            switch (geoError.code) {
                case 1:
                    error.textContent = "Доступ к геолокации отклонён. Введите город вручную.";
                    break;
                case 2:
                    error.textContent = "Местоположение недоступно. Введите город вручную.";
                    break;
                case 3:
                    error.textContent = "Время ожидания геолокации истекло. Введите город вручную.";
                    break;
                default:
                    error.textContent = "Не удалось получить местоположение. Введите город вручную.";
            }
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 }
    );
}

// 1.2 Current location name
async function getLocationName(city) {
    const params = new URLSearchParams({
        lat: city.latitude,
        lon: city.longitude,
        format: "jsonv2",
        addressdetails: "1",
        "accept-language": "ru",
        zoom: "10"
    });

    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`);
        if (!response.ok) { throw new Error("Ошибка HTTP: " + response.status); }
        const data = await response.json();
        const address = data.address || {};
        const locality =
            address.city ||
            address.town ||
            address.village ||
            address.municipality ||
            address.hamlet;

        city.name = locality || "Неизвестный населённый пункт";
        city.country = address.country || "";
        city.locationError = null;
    } catch (err) {
        city.locationError = "Не удалось определить город";
        console.error(err);
    } finally {
        city.locationLoading = false;
        saveCities();
        renderCities();
    }
}



// 2. Search
const input = document.getElementById("cityInput");
const suggestions = document.getElementById("suggestions");
const error = document.getElementById("error");
const add_button = document.getElementById("addCityButton");
const cities_list = document.getElementById("citiesList");

let selectedCity = null;
let cities = [];
let timer;
let controller;

// 2.1 Input city
input.addEventListener("input", () => {
    clearTimeout(timer);
    controller?.abort();

    selectedCity = null;
    error.textContent = "";
    suggestions.replaceChildren();

    const query = input.value.trim();
    if (query.length < 3) return;

    timer = setTimeout(() => searchCities(query), 300);
});

// 2.2 Find cities
async function searchCities(query) {
    controller = new AbortController();
    const params = new URLSearchParams({ name: query, count: 5, language: "ru" });
    const url = `https://geocoding-api.open-meteo.com/v1/search?${params}`;

    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) { throw new Error("Ошибка HTTP: " + response.status); }

        const data = await response.json();

        const valid_cities = (data.results || []).filter(city =>
            city.name &&
            (city.country || city.country_code) &&
            Number.isFinite(city.latitude) &&
            Number.isFinite(city.longitude)
        );
        if (valid_cities.length === 0) {
            error.textContent = "Город не найден";
            return;
        }

        valid_cities.forEach(city => {
            const country = city.country || city.country_code;
            const region = [city.admin1, city.admin2].filter(Boolean).join(", ");
            const li = document.createElement("li");
            const button = document.createElement("button");

            button.textContent = `${city.name}, ${region ? region + ", " : ""}${country}`;
            button.addEventListener("click", () => { selectCity({ ...city, country }); });

            li.append(button);
            suggestions.append(li);
        });

    } catch (err) {
        if (err.name !== "AbortError") {
            error.textContent = "Не удалось выполнить поиск";
            console.error(err);
        }
    }
}

// 2.3 Choose city
function selectCity(city) {
    selectedCity = {
        name: city.name,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude,
        timezone: city.timezone,
        isCurrentLocation: false
    };

    input.value = `${city.name}, ${city.country}`;
    suggestions.replaceChildren();
    error.textContent = "";
}

// 2.4 Add city
function addCity(city) {
    if (!city) {
        error.textContent = "Сначала выберите город из списка";
        return;
    }

    const exists = cities.some(item =>
        !item.isCurrentLocation &&
        item.latitude === city.latitude &&
        item.longitude === city.longitude
    );

    if (exists) {
        error.textContent = "Этот город уже добавлен";
        return;
    }

    const new_city = {...city, weather: null, loading: true, weatherError: null};
    cities.push(new_city);
    saveCities();

    input.value = "";
    selectedCity = null;
    suggestions.replaceChildren();
    error.textContent = "";

    loadWeather(new_city);
    return new_city;
}

add_button.addEventListener("click", () => addCity(selectedCity));



// 3. Cities
// 3.1 Cities list 
function renderCities() {
    cities_list.replaceChildren();
    cities.forEach(city => {
        const li = document.createElement("li");
        const title = document.createElement("h3");
        title.textContent = city.isCurrentLocation ? "Текущее местоположение" : `${city.name}, ${city.country}`;
        li.append(title);

        if (city.isCurrentLocation) {
            const location = document.createElement("p");
            if (city.locationLoading) { location.textContent = "Определяем город..."; }
            else if (city.locationError) { location.textContent = city.locationError;}
            else { location.textContent = [city.name, city.country].filter(Boolean).join(", ") || "Город не определён"; }
            li.append(location);
        }

        if (city.loading) {
            const message = document.createElement("p");
            message.textContent = "Загрузка погоды...";
            li.append(message);
        }

        else if (city.weatherError) {
            const message = document.createElement("p");
            message.textContent = "Ошибка: " + city.weatherError;
            li.append(message);
        }

        else if (city.weather) {
            const { current, daily } = city.weather;
            const current_info = document.createElement("p");
            current_info.textContent =
                `Сейчас: ${current.temperature_2m} °C`;
            li.append(current_info);
            const forecast = document.createElement("ul");
            daily.time.forEach((date, index) => {
                const min = daily.temperature_2m_min[index];
                const max = daily.temperature_2m_max[index];
                const rain = daily.precipitation_probability_max[index];
                const day = document.createElement("li");
                day.textContent = `${date}: ${min}...${max} °C, вероятность осадков: ${rain ?? "нет данных"}%`;
                forecast.append(day);
            });
            li.append(forecast);
        }
        cities_list.append(li);
    });
}

// 3.2 City weather
async function loadWeather(city) {
    city.loading = true;
    city.weatherError = null;

    renderCities();

    const params = new URLSearchParams({
        latitude: city.latitude,
        longitude: city.longitude,
        current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        forecast_days: "7",
        timezone: city.timezone || "auto"
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params}`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Ошибка HTTP: " + response.status);
        }

        city.weather = await response.json();

    } catch (err) {
        city.weatherError = err.message;
        console.error(err);

    } finally {
        city.loading = false;
        renderCities();
    }
}

// 3.3 Refresh button
const refresh_button = document.getElementById("refreshButton");
refresh_button.addEventListener("click", () => {
    const currentCity = cities.find(city => city.isCurrentLocation);
    cities.filter(city => !city.isCurrentLocation).forEach(city => loadWeather(city));
    if (currentCity) { getCurrentLocation(); }
});

if (!restoreCities()) { getCurrentLocation(); }