const getWeather = async (req, res) => {
  try {
    const { city, lat, lon } = req.query;
    let currentUrl, forecastUrl;

    if (lat && lon) {
      currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`;
      forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`;
    } else if (city) {
      currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city},BD&appid=${process.env.WEATHER_API_KEY}&units=metric`;
      forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city},BD&appid=${process.env.WEATHER_API_KEY}&units=metric`;
    } else {
      return res.status(400).json({ message: "Please provide a city or coordinates" });
    }

    // Fetch current weather
    const currentRes = await fetch(currentUrl);
    if (!currentRes.ok) return res.status(currentRes.status).json({ message: "City not found" });
    const currentData = await currentRes.json();

    // Fetch 5-day forecast
    const forecastRes = await fetch(forecastUrl);
    const forecastData = await forecastRes.json();

    // OpenWeatherMap returns 40 items (every 3 hours). We will filter to get 1 reading per day (around 12:00 PM)
    const dailyForecast = [];
    const seenDates = new Set();

    forecastData.list.forEach(item => {
      const date = item.dt_txt.split(' ')[0]; // Extract YYYY-MM-DD
      const time = item.dt_txt.split(' ')[1]; // Extract HH:MM:SS

      // Pick the reading closest to 12:00 PM (12:00:00) for each day
      if (time === '12:00:00' && !seenDates.has(date)) {
        dailyForecast.push({
          date: date,
          temp_max: item.main.temp_max,
          temp_min: item.main.temp_min,
          condition: item.weather[0].description,
          icon: item.weather[0].icon,
          humidity: item.main.humidity,
          pop: item.pop * 100 // Probability of precipitation in %
        });
        seenDates.add(date);
      }
    });

    const weatherData = {
      city: currentData.name,
      temperature: currentData.main.temp,
      feels_like: currentData.main.feels_like,
      humidity: currentData.main.humidity,
      condition: currentData.weather[0].description,
      icon: currentData.weather[0].icon,
      forecast: dailyForecast.slice(0, 5) // Return exactly 5 days
    };

    res.status(200).json({ success: true, weather: weatherData });

  } catch (error) {
    console.error("Weather Error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getWeather };