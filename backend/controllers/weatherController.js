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

    forecastData.list.forEach(item => {
      const date = item.dt_txt.split(' ')[0]; // Extract YYYY-MM-DD
      const time = item.dt_txt.split(' ')[1]; // Extract HH:MM:SS

      if (!dailyData[date]) {
        dailyData[date] = {
          temp_max: -Infinity,
          temp_min: Infinity,
          condition: item.weather[0].description,
          icon: item.weather[0].icon,
          pop: item.pop * 100
        };
      }

      // FIXED: Use actual temp to calculate true max and min for the day
      if (item.main.temp > dailyData[date].temp_max) dailyData[date].temp_max = item.main.temp;
      if (item.main.temp < dailyData[date].temp_min) dailyData[date].temp_min = item.main.temp;

      // Pick the condition/icon from around 12:00 PM for the daily display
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

module.exports = { getWeather };