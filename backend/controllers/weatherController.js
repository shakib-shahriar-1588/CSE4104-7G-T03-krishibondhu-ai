// ============================================================
// KrishiBondhu AI — Weather Controller
// Weather providers: Open-Meteo → OpenWeatherMap → wttr.in
// Reverse geocode: OpenWeatherMap → Nominatim → BigDataCloud
// City geocode: Open-Meteo → OWM → Nominatim
// In-memory caching (10 min weather, 1 hour geocode)
// ============================================================

const USER_AGENT = 'KrishiBondhuAI/1.0 (farming weather app; contact: krishibondhu@example.com)';

// ---------- WMO code → condition text ----------
const getConditionText = (code, lang) => {
  const en = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Depositing rime fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
    56: 'Light freezing drizzle', 57: 'Dense freezing drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    66: 'Light freezing rain', 67: 'Heavy freezing rain',
    71: 'Slight snowfall', 73: 'Moderate snowfall', 75: 'Heavy snowfall',
    77: 'Snow grains',
    80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
    85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail'
  };
  const bn = {
    0: 'পরিষ্কার আকাশ', 1: 'প্রধানত পরিষ্কার', 2: 'আংশিক মেঘলা', 3: 'মেঘলা',
    45: 'কুয়াশা', 48: 'জমাট কুয়াশা',
    51: 'হালকা গুঁড়ি গুঁড়ি বৃষ্টি', 53: 'মাঝারি গুঁড়ি গুঁড়ি বৃষ্টি', 55: 'ঘন গুঁড়ি গুঁড়ি বৃষ্টি',
    56: 'হালকা হিমায়িত গুঁড়ি বৃষ্টি', 57: 'ঘন হিমায়িত গুঁড়ি বৃষ্টি',
    61: 'হালকা বৃষ্টি', 63: 'মাঝারি বৃষ্টি', 65: 'ভারী বৃষ্টি',
    66: 'হালকা হিমায়িত বৃষ্টি', 67: 'ভারী হিমায়িত বৃষ্টি',
    71: 'হালকা তুষারপাত', 73: 'মাঝারি তুষারপাত', 75: 'ভারী তুষারপাত',
    77: 'তুষার দানা',
    80: 'হালকা বৃষ্টির ঝাপটা', 81: 'মাঝারি বৃষ্টির ঝাপটা', 82: 'তীব্র বৃষ্টির ঝাপটা',
    85: 'হালকা তুষার ঝাপটা', 86: 'ভারী তুষার ঝাপটা',
    95: 'বজ্রঝড়', 96: 'হালকা শিলাবৃষ্টি সহ বজ্রঝড়', 99: 'ভারী শিলাবৃষ্টি সহ বজ্রঝড়'
  };
  const map = lang === 'bn' ? bn : en;
  return map[code] || (lang === 'bn' ? 'আবহাওয়া' : 'Weather');
};

const getIconCode = (code) => {
  if ([0, 1].includes(code)) return '01d';
  if ([2, 3].includes(code)) return '03d';
  if ([45, 48].includes(code)) return '50d';
  if ([51, 53, 55, 56, 57].includes(code)) return '09d';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '10d';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '13d';
  if ([95, 96, 99].includes(code)) return '11d';
  return '03d';
};

// wttr.in weather code → WMO code mapping
const WTTR_TO_WMO = {
  113: 0, 116: 2, 119: 3, 122: 3, 143: 45,
  176: 80, 179: 71, 182: 66, 185: 56, 200: 95,
  227: 71, 230: 75, 248: 45, 260: 48,
  263: 51, 266: 51, 281: 56, 284: 57,
  293: 61, 296: 61, 299: 63, 302: 63, 305: 65, 308: 65,
  311: 66, 314: 67, 317: 66, 320: 67,
  323: 71, 326: 71, 329: 73, 332: 73, 335: 75, 338: 75, 350: 77,
  353: 80, 356: 81, 359: 82, 362: 85, 365: 86, 368: 85, 371: 86,
  374: 77, 377: 77,
  386: 95, 389: 95, 392: 95, 395: 95
};
const wttrToWmo = (code) => WTTR_TO_WMO[code] ?? 3;

// ---------- In-memory cache ----------
const weatherCache = new Map();
const geoCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;      // 10 min for weather
const GEO_CACHE_TTL_MS = 60 * 60 * 1000;   // 1 hour for geocoding

const cacheGet = (map, key) => {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { map.delete(key); return null; }
  return entry.data;
};
const cacheSet = (map, key, data, ttl) => {
  map.set(key, { data, expiresAt: Date.now() + ttl });
  if (map.size > 500) {
    const firstKey = map.keys().next().value;
    map.delete(firstKey);
  }
};

// ---------- Reverse geocode: GPS → place name ----------
// Order: OpenWeatherMap (server-side friendly) → Nominatim → BigDataCloud
const reverseGeocode = async (lat, lon, lang) => {
  const cacheKey = `rev:${lat.toFixed(3)},${lon.toFixed(3)},${lang}`;
  const cached = cacheGet(geoCache, cacheKey);
  if (cached) return cached;

  // 1. OpenWeatherMap reverse geocoding (uses existing WEATHER_API_KEY)
  const owmKey = process.env.WEATHER_API_KEY;
  if (owmKey) {
    try {
      const url = `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${owmKey}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length) {
          const r = data[0];
          const parts = [r.name, r.state, r.country].filter(Boolean);
          const name = parts.join(', ');
          if (name) {
            cacheSet(geoCache, cacheKey, name, GEO_CACHE_TTL_MS);
            return name;
          }
        }
      } else {
        console.warn(`OWM reverse geocode failed with status ${res.status}`);
      }
    } catch (e) {
      console.warn('OWM reverse geocode failed:', e.message);
    }
  }

  // 2. Nominatim (with a proper User-Agent)
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=14&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': lang === 'bn' ? 'bn' : 'en'
      }
    });
    if (res.ok) {
      const geo = await res.json();
      const a = geo.address || {};
      const parts = [
        a.village || a.hamlet || a.neighbourhood || a.suburb || a.town || a.city,
        a.county,
        a.state_district || a.state
      ].filter(Boolean);
      const unique = [...new Set(parts)];
      const name = unique.length ? unique.join(', ') : null;
      if (name) {
        cacheSet(geoCache, cacheKey, name, GEO_CACHE_TTL_MS);
        return name;
      }
    } else {
      console.warn(`Nominatim reverse geocode failed with status ${res.status}`);
    }
  } catch (e) {
    console.error('Nominatim reverse geocode failed:', e.message);
  }

  // 3. BigDataCloud fallback (last resort)
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${lang === 'bn' ? 'bn' : 'en'}`;
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.ok) {
      const data = await res.json();
      const parts = [
        data.locality || data.city,
        data.principalSubdivision || data.localityInfo?.administrative?.[1]?.name
      ].filter(Boolean);
      const unique = [...new Set(parts)];
      const name = unique.length ? unique.join(', ') : null;
      if (name) {
        cacheSet(geoCache, cacheKey, name, GEO_CACHE_TTL_MS);
        return name;
      }
    }
  } catch (e) {
    console.error('BigDataCloud reverse geocode failed:', e.message);
  }

  return null;
};

// ---------- Geocode a city name ----------
// Order: Open-Meteo → OWM → Nominatim
const geocodeCity = async (cityName) => {
  const q = cityName.trim();
  const cacheKey = `geo:${q.toLowerCase()}`;
  const cached = cacheGet(geoCache, cacheKey);
  if (cached) return cached;

  // Try Open-Meteo geocoding
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&countryCode=BD`;
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.ok) {
      const data = await res.json();
      if (data.results && data.results.length) {
        const r = data.results[0];
        const result = {
          latitude: r.latitude,
          longitude: r.longitude,
          displayName: r.admin1 ? `${r.name}, ${r.admin1}` : r.name
        };
        cacheSet(geoCache, cacheKey, result, GEO_CACHE_TTL_MS);
        return result;
      }
    }
  } catch (e) {
    console.warn('Open-Meteo geocode failed:', e.message);
  }

  // OWM forward geocoding
  const owmKey = process.env.WEATHER_API_KEY;
  if (owmKey) {
    try {
      const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)},BD&limit=1&appid=${owmKey}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length) {
          const r = data[0];
          const result = {
            latitude: r.lat,
            longitude: r.lon,
            displayName: r.state ? `${r.name}, ${r.state}` : r.name
          };
          cacheSet(geoCache, cacheKey, result, GEO_CACHE_TTL_MS);
          return result;
        }
      }
    } catch (e) {
      console.warn('OWM geocode failed:', e.message);
    }
  }

  // Nominatim search fallback
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&countrycodes=bd&limit=1&addressdetails=1`;
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.ok) {
      const data = await res.json();
      if (data && data.length) {
        const r = data[0];
        const a = r.address || {};
        const name = r.name || (r.display_name ? r.display_name.split(',')[0] : q);
        const state = a.state || a.county || '';
        const result = {
          latitude: parseFloat(r.lat),
          longitude: parseFloat(r.lon),
          displayName: state ? `${name}, ${state}` : name
        };
        cacheSet(geoCache, cacheKey, result, GEO_CACHE_TTL_MS);
        return result;
      }
    }
  } catch (e) {
    console.error('Nominatim geocode failed:', e.message);
  }

  return null;
};

// ============================================================
// WEATHER PROVIDERS (unchanged from previous version)
// ============================================================

const fetchOpenMeteo = async (lat, lon, lang, displayCity) => {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=6`;

  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  const data = await res.json();

  if (!res.ok || data.error) {
    throw new Error(`Open-Meteo HTTP ${res.status}: ${data.reason || 'unknown'}`);
  }
  if (!data.current || !data.daily) {
    throw new Error('Open-Meteo incomplete response');
  }

  const current = data.current;
  const currentCode = current.weather_code;
  const daily = data.daily;

  const forecast = [];
  for (let i = 1; i < daily.time.length && forecast.length < 5; i++) {
    forecast.push({
      date: daily.time[i],
      temp_max: daily.temperature_2m_max[i],
      temp_min: daily.temperature_2m_min[i],
      condition: getConditionText(daily.weather_code[i], lang),
      icon: getIconCode(daily.weather_code[i]),
      pop: daily.precipitation_probability_max[i] || 0
    });
  }

  return {
    city: displayCity,
    temperature: current.temperature_2m,
    feels_like: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    condition: getConditionText(currentCode, lang),
    icon: getIconCode(currentCode),
    forecast
  };
};

const fetchOWM = async (lat, lon, lang, displayCity) => {
  const key = process.env.WEATHER_API_KEY;
  if (!key) throw new Error('No WEATHER_API_KEY configured');

  const langParam = lang === 'bn' ? 'bn' : 'en';
  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}&units=metric&lang=${langParam}`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${key}&units=metric&lang=${langParam}`;

  const [curRes, fcRes] = await Promise.all([fetch(currentUrl), fetch(forecastUrl)]);
  if (!curRes.ok || !fcRes.ok) {
    throw new Error(`OWM HTTP ${curRes.status}/${fcRes.status}`);
  }

  const cur = await curRes.json();
  const fc = await fcRes.json();

  const todayStr = new Date().toISOString().split('T')[0];
  const daily = {};

  (fc.list || []).forEach(item => {
    const date = item.dt_txt.split(' ')[0];
    const time = item.dt_txt.split(' ')[1];
    if (date === todayStr) return;

    if (!daily[date]) {
      daily[date] = {
        temp_max: -Infinity,
        temp_min: Infinity,
        condition: item.weather[0].description,
        icon: item.weather[0].icon,
        pop: item.pop * 100
      };
    }
    if (item.main.temp_max > daily[date].temp_max) daily[date].temp_max = item.main.temp_max;
    if (item.main.temp_min < daily[date].temp_min) daily[date].temp_min = item.main.temp_min;

    if (time === '12:00:00') {
      daily[date].condition = item.weather[0].description;
      daily[date].icon = item.weather[0].icon;
      daily[date].pop = item.pop * 100;
    }
  });

  const forecast = Object.keys(daily).slice(0, 5).map(date => ({
    date,
    ...daily[date]
  }));

  return {
    city: displayCity,
    temperature: cur.main.temp,
    feels_like: cur.main.feels_like,
    humidity: cur.main.humidity,
    condition: cur.weather[0].description,
    icon: cur.weather[0].icon,
    forecast
  };
};

const fetchWttr = async (lat, lon, lang, displayCity) => {
  const url = `https://wttr.in/${lat},${lon}?format=j1`;

  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`wttr.in HTTP ${res.status}`);

  const data = await res.json();
  const current = data.current_condition?.[0];
  if (!current) throw new Error('wttr.in missing current_condition');

  const currentWmo = wttrToWmo(parseInt(current.weatherCode, 10));

  const todayStr = new Date().toISOString().split('T')[0];
  const forecast = [];

  for (const day of (data.weather || [])) {
    if (day.date === todayStr) continue;
    if (forecast.length >= 5) break;

    const hourly = day.hourly || [];
    const noon = hourly.find(h => h.time === '1200') || hourly[0] || {};
    const dayWmo = wttrToWmo(parseInt(noon.weatherCode ?? '113', 10));

    forecast.push({
      date: day.date,
      temp_max: parseFloat(day.maxtempC),
      temp_min: parseFloat(day.mintempC),
      condition: getConditionText(dayWmo, lang),
      icon: getIconCode(dayWmo),
      pop: noon.chanceofrain ? parseFloat(noon.chanceofrain) : 0
    });
  }

  return {
    city: displayCity,
    temperature: parseFloat(current.temp_C),
    feels_like: parseFloat(current.FeelsLikeC),
    humidity: parseFloat(current.humidity),
    condition: getConditionText(currentWmo, lang),
    icon: getIconCode(currentWmo),
    forecast
  };
};

// ============================================================
// MAIN HANDLER: getWeather
// ============================================================
const getWeather = async (req, res) => {
  try {
    const { city, lat, lon, lang } = req.query;
    const language = lang || 'en';

    let latitude, longitude, displayCity;

    if (lat && lon) {
      latitude = parseFloat(lat);
      longitude = parseFloat(lon);

      if (!isFinite(latitude) || !isFinite(longitude) ||
          latitude < -90 || latitude > 90 ||
          longitude < -180 || longitude > 180) {
        console.error(`Invalid coordinates received: lat=${lat}, lon=${lon}`);
        return res.status(400).json({ message: 'Invalid coordinates' });
      }

      displayCity = await reverseGeocode(latitude, longitude, language);
      if (!displayCity) displayCity = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
    } else if (city) {
      const geo = await geocodeCity(city);
      if (!geo) return res.status(404).json({ message: 'City not found' });
      latitude = geo.latitude;
      longitude = geo.longitude;
      displayCity = geo.displayName;
    } else {
      return res.status(400).json({ message: 'Please provide a city or coordinates' });
    }

    // Cache check (~1 km precision)
    const cacheKey = `${latitude.toFixed(2)},${longitude.toFixed(2)},${language}`;
    const cached = cacheGet(weatherCache, cacheKey);
    if (cached) {
      return res.status(200).json({ success: true, weather: cached });
    }

    let weather = null;

    try {
      weather = await fetchOpenMeteo(latitude, longitude, language, displayCity);
    } catch (e1) {
      console.warn('Open-Meteo failed:', e1.message);

      try {
        weather = await fetchOWM(latitude, longitude, language, displayCity);
      } catch (e2) {
        console.warn('OWM fallback failed:', e2.message);

        try {
          weather = await fetchWttr(latitude, longitude, language, displayCity);
        } catch (e3) {
          console.error('All weather providers failed:', e1.message, e2.message, e3.message);
          return res.status(502).json({
            message: 'Weather service error',
            detail: 'All weather providers are currently unavailable. Please try again shortly.'
          });
        }
      }
    }

    cacheSet(weatherCache, cacheKey, weather, CACHE_TTL_MS);
    res.status(200).json({ success: true, weather });
  } catch (error) {
    console.error('Weather Error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ============================================================
// searchLocations — Open-Meteo → OWM → Nominatim
// ============================================================
const searchLocations = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || query.trim().length < 2) {
      return res.status(200).json({ success: true, results: [] });
    }

    const q = query.trim();
    const owmKey = process.env.WEATHER_API_KEY;

    // 1. Open-Meteo geocoding
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=en&countryCode=BD`;
      const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
      if (response.ok) {
        const data = await response.json();
        const results = (data.results || []).map(item => ({
          name: item.name,
          state: item.admin1 || '',
          lat: item.latitude,
          lon: item.longitude
        }));
        if (results.length > 0) {
          return res.status(200).json({ success: true, results });
        }
      }
    } catch (e) {
      console.warn('Open-Meteo geocoding failed:', e.message);
    }

    // 2. OWM forward geocoding fallback
    if (owmKey) {
      try {
        const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)},BD&limit=10&appid=${owmKey}`;
        const response = await fetch(url);
        if (response.ok) {
          const data = await response.json();
          const results = (data || []).map(item => ({
            name: item.name,
            state: item.state || '',
            lat: item.lat,
            lon: item.lon
          }));
          if (results.length > 0) {
            return res.status(200).json({ success: true, results });
          }
        }
      } catch (e) {
        console.warn('OWM geocoding failed:', e.message);
      }
    }

    // 3. Nominatim search fallback
    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&countrycodes=bd&limit=10&addressdetails=1`;
      const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
      if (response.ok) {
        const data = await response.json();
        const results = (data || []).map(item => {
          const a = item.address || {};
          const state = a.state || a.county || '';
          const name = item.name || (item.display_name ? item.display_name.split(',')[0] : q);
          return {
            name,
            state,
            lat: parseFloat(item.lat),
            lon: parseFloat(item.lon)
          };
        });
        return res.status(200).json({ success: true, results });
      }
    } catch (e) {
      console.error('Nominatim search failed:', e.message);
    }

    res.status(200).json({ success: true, results: [] });
  } catch (error) {
    console.error('Geocoding search error:', error);
    res.status(500).json({ message: 'Search failed' });
  }
};

module.exports = { getWeather, searchLocations };