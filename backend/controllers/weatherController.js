const getWeather = async (req, res) => {
  try {
    // Get city, lat, and lon from the URL query
    const { city, lat, lon } = req.query;
    let url;

    // If lat and lon are provided, use the coordinate endpoint
    if (lat && lon) {
      url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`;
    } 
    // Otherwise, fall back to the city endpoint
    else if (city) {
      url = `https://api.openweathermap.org/data/2.5/weather?q=${city},BD&appid=${process.env.WEATHER_API_KEY}&units=metric`;
    } 
    else {
      return res.status(400).json({ message: "Please provide a city or coordinates" });
    }

    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response.json();
      return res.status(response.status).json({ 
        message: "Failed to fetch weather", 
        error: errorData.message 
      });
    }

    const data = await response.json();

    const weatherData = {
      city: data.name, // OpenWeatherMap automatically returns the city name based on coordinates
      temperature: data.main.temp,
      feels_like: data.main.feels_like,
      humidity: data.main.humidity,
      condition: data.weather[0].description,
      icon: data.weather[0].icon
    };

    res.status(200).json({ success: true, weather: weatherData });

  } catch (error) {
    console.error("Weather Error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getWeather };