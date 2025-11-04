// script.js — używa XMLHttpRequest dla Current Weather i fetch() dla Forecast
// Uwaga: zamień klucz na swój po zakończeniu zajęć
const API_KEY = '7fdebce71f3a0a005200dd7c81be5571';

const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const currentDiv = document.getElementById('current');
const forecastDiv = document.getElementById('forecast');

searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (!city) {
        alert('Wpisz nazwę miejscowości.');
        return;
    }
    fetchCurrentWeather(city);
    fetchForecast(city);
});

// --- XMLHttpRequest dla Current Weather ---
function fetchCurrentWeather(city) {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=
        ${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=pl`;
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);

    xhr.onreadystatechange = function() {
        if (xhr.readyState === XMLHttpRequest.DONE) {
            console.log('Current Weather raw response:', xhr.responseText); // do zrzutu ekranu
            if (xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    showCurrentWeather(data);
                } catch (e) {
                    console.error('Błąd parsowania JSON:', e);
                    currentDiv.style.display = 'block';
                    currentDiv.innerHTML = '<strong>Błąd parsowania odpowiedzi serwera.</strong>';
                }
            } else {
                currentDiv.style.display = 'block';
                currentDiv.innerHTML = `<strong>Błąd pobierania pogody (status ${xhr.status}).</strong>`;
            }
        }
    };

    xhr.send();
}

// render pogody bieżącej
function showCurrentWeather(data) {
    if (!data || !data.weather) {
        currentDiv.style.display = 'block';
        currentDiv.innerHTML = '<strong>Brak danych.</strong>';
        return;
    }
    const icon = data.weather[0].icon;
    const description = data.weather[0].description;
    const temp = data.main.temp;
    const humidity = data.main.humidity;
    const wind = data.wind.speed;
    const cityName = data.name + (data.sys && data.sys.country ? ', ' + data.sys.country : '');

    currentDiv.style.display = 'block';
    currentDiv.innerHTML = `
    <h2>Pogoda bieżąca — ${escapeHtml(cityName)}</h2>
    <div style="display:flex;align-items:center;gap:12px;">
      <img class="icon" src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${escapeHtml(description)}" />
      <div>
        <div style="font-size:20px;"><strong>${temp}°C</strong></div>
        <div class="meta">${escapeHtml(description)}</div>
        <div class="meta">Wilgotność: ${humidity}% · Wiatr: ${wind} m/s</div>
      </div>
    </div>
  `;
}

// --- Fetch API dla 5-day forecast ---
function fetchForecast(city) {
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=
        ${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=pl`;
    // pokaż placeholder
    forecastDiv.style.display = 'block';
    forecastDiv.innerHTML = '<em>Ładowanie prognozy...</em>';

    fetch(url)
        .then(response => {
            return response.text().then(txt => {
                console.log('Forecast raw response:', txt); // do zrzutu ekranu
                // zwracamy także parsed JSON
                return { status: response.status, text: txt };
            });
        })
        .then(obj => {
            if (obj.status === 200) {
                const data = JSON.parse(obj.text);
                showForecast(data);
            } else {
                forecastDiv.innerHTML = `<strong>Błąd pobierania prognozy (status ${obj.status}).</strong>`;
            }
        })
        .catch(err => {
            console.error('Fetch error:', err);
            forecastDiv.innerHTML = `<strong>Błąd sieci lub CORS: ${err}</strong>`;
        });
}

function showForecast(data) {
    if (!data || !Array.isArray(data.list)) {
        forecastDiv.innerHTML = '<strong>Brak danych prognozy.</strong>';
        return;
    }

    // prosty widok: pokaż kolejne 8 wpisów (24 godziny przy interwale 3h)
    const itemsToShow = 8;
    const list = data.list.slice(0, itemsToShow);

    let html = `<h2>Prognoza (najbliższe ${list.length*3}h) — ${escapeHtml(data.city ? data.city.name : '')}</h2>`;
    html += '<div class="forecast-grid">';
    for (const item of list) {
        const dt = item.dt_txt;
        const temp = item.main.temp.toFixed(1);
        const desc = item.weather[0].description;
        const icon = item.weather[0].icon;
        html += `
      <div class="forecast-item">
        <div class="meta">${escapeHtml(dt)}</div>
        <img class="icon" src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${escapeHtml(desc)}" />
        <div><strong>${temp}°C</strong></div>
        <div class="meta">${escapeHtml(desc)}</div>
      </div>
    `;
    }
    html += '</div>';
    forecastDiv.innerHTML = html;
}

// minimalistyczne zabezpieczenie przed XSS przy wyświetlaniu prostego tekstu
function escapeHtml(str) {
    if (!str && str !== 0) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
