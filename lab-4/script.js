// 0. Setup
const input = document.getElementById("cityInput");
const suggestions = document.getElementById("suggestions");
const error = document.getElementById("error");
const add_button = document.getElementById("addCityButton");
const cities_list = document.getElementById("citiesList");

let selectedCity = null;
let cities = [];
let timer;
let controller;



// 1. Search
// 1.1 Input city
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

// 1.2 Chech city
async function searchCities(query) {
    controller = new AbortController();
    const params = new URLSearchParams({ name: query, count: 5, language: "ru" });
    const url = `https://geocoding-api.open-meteo.com/v1/search?${params}`;

    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) { throw new Error("Ошибка HTTP: " + response.status); }

        const data = await response.json();

        const validCities = (data.results || []).filter(city =>
            city.name &&
            (city.country || city.country_code) &&
            Number.isFinite(city.latitude) &&
            Number.isFinite(city.longitude)
        );
        if (validCities.length === 0) {
            error.textContent = "Город не найден";
            return;
        }

        validCities.forEach(city => {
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

// 1.3 Choose city
function selectCity(city) {
    selectedCity = {
        name: city.name,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude,
        timezone: city.timezone
    };

    input.value = `${city.name}, ${city.country}`;
    suggestions.replaceChildren();
    error.textContent = "";
}

// 1.4 Add city
function addCity(city) {
    if (!city) {
        error.textContent = "Сначала выберите город из списка";
        return;
    }

    const exists = cities.some(item =>
        item.latitude === city.latitude &&
        item.longitude === city.longitude
    );

    if (exists) {
        error.textContent = "Этот город уже добавлен";
        return;
    }

    const newCity = {...city, weather: null, loading: true, weatherError: null};
    cities.push(newCity);

    input.value = "";
    selectedCity = null;
    suggestions.replaceChildren();
    error.textContent = "";

    loadWeather(newCity);
}

add_button.addEventListener("click", () => addCity(selectedCity));



// 2. Cities
// 2.1 Cities list 
function renderCities() {
    cities_list.replaceChildren();
    cities.forEach(city => {
        const li = document.createElement("li");
        const title = document.createElement("h3");
        title.textContent = `${city.name}, ${city.country}`;
        li.append(title);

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
            const currentInfo = document.createElement("p");
            currentInfo.textContent =
                `Сейчас: ${current.temperature_2m} °C`;
            li.append(currentInfo);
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

// 2.2 City weather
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
