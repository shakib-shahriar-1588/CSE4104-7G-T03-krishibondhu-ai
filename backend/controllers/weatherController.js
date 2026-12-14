const getWeather = async (req, res) => {
  try {
    const { city, lat, lon, lang } = req.query;
    const language = lang || 'en';
    let currentUrl, forecastUrl;

    if (lat && lon) {
      currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric&lang=${language}`;
      forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric&lang=${language}`;
    } else if (city) {
      currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city},BD&appid=${process.env.WEATHER_API_KEY}&units=metric&lang=${language}`;
      forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city},BD&appid=${process.env.WEATHER_API_KEY}&units=metric&lang=${language}`;
    } else {
      return res.status(400).json({ message: "Please provide a city or coordinates" });
    }

    const currentRes = await fetch(currentUrl);
    if (!currentRes.ok) return res.status(currentRes.status).json({ message: "City not found" });
    const currentData = await currentRes.json();

    const forecastRes = await fetch(forecastUrl);
    const forecastData = await forecastRes.json();

    // Group forecast by day to get accurate Max/Min temps
    const dailyData = {};
    const todayDate = new Date().toISOString().split('T')[0];

    forecastData.list.forEach(item => {
      const date = item.dt_txt.split(' ')[0];
      const time = item.dt_txt.split(' ')[1];

      // Skip today's entries so the forecast starts from tomorrow
      if (date === todayDate) return;

      if (!dailyData[date]) {
        dailyData[date] = {
          temp_max: -Infinity,
          temp_min: Infinity,
          condition: item.weather[0].description,
          icon: item.weather[0].icon,
          pop: item.pop * 100
        };
      }

      if (item.main.temp > dailyData[date].temp_max) dailyData[date].temp_max = item.main.temp;
      if (item.main.temp < dailyData[date].temp_min) dailyData[date].temp_min = item.main.temp;

      if (time === '12:00:00') {
        dailyData[date].condition = item.weather[0].description;
        dailyData[date].icon = item.weather[0].icon;
        dailyData[date].pop = item.pop * 100;
      }
    });

    const dailyForecast = Object.keys(dailyData).map(date => ({
      date: date,
      ...dailyData[date]
    })).slice(0, 5);

    const weatherData = {
      city: currentData.name,
      temperature: currentData.main.temp,
      feels_like: currentData.main.feels_like,
      humidity: currentData.main.humidity,
      condition: currentData.weather[0].description,
      icon: currentData.weather[0].icon,
      forecast: dailyForecast
    };

    res.status(200).json({ success: true, weather: weatherData });

  } catch (error) {
    console.error("Weather Error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// NEW: Dynamic location search (villages, thanas, districts) via OWM geocoding
const searchLocations = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || query.trim().length < 2) {
      return res.status(200).json({ success: true, results: [] });
    }

    const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
      query.trim()
    )},BD&limit=10&appid=${process.env.WEATHER_API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      return res.status(200).json({ success: true, results: [] });
    }

    const data = await response.json();
    const results = data.map(item => ({
      name: item.name,
      state: item.state || '',
      lat: item.lat,
      lon: item.lon,
    }));

    res.status(200).json({ success: true, results });
  } catch (error) {
    console.error('Geocoding search error:', error);
    res.status(500).json({ message: 'Search failed' });
  }
};

module.exports = { getWeather, searchLocations };