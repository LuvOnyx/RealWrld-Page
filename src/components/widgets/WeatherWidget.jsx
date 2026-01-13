import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import GlassCard from "@/components/ui/GlassCard";
import {
    Cloud,
    Sun,
    CloudRain,
    CloudSnow,
    CloudLightning,
    Wind,
    Droplets,
    Thermometer,
    MapPin
} from "lucide-react";

// Free weather API - no key required for basic usage
// OR you can use OpenWeatherMap with a free API key

const weatherIcons = {
    clear: Sun,
    sunny: Sun,
    clouds: Cloud,
    cloudy: Cloud,
    rain: CloudRain,
    drizzle: CloudRain,
    thunderstorm: CloudLightning,
    snow: CloudSnow,
    mist: Cloud,
    fog: Cloud
};

export default function WeatherWidget({
    city = "Los Angeles",
    apiKey = null, // OpenWeatherMap API key (optional, for real data)
    compact = false
}) {
    const [weather, setWeather] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchWeather = async () => {
            setLoading(true);

            if (apiKey) {
                try {
                    const response = await fetch(
                        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=imperial`
                    );
                    if (response.ok) {
                        const data = await response.json();
                        setWeather({
                            temp: Math.round(data.main.temp),
                            feels_like: Math.round(data.main.feels_like),
                            humidity: data.main.humidity,
                            wind: Math.round(data.wind.speed),
                            condition: data.weather[0].main.toLowerCase(),
                            description: data.weather[0].description,
                            city: data.name
                        });
                    }
                } catch (error) {
                    console.error('Weather fetch error:', error);
                }
            }

            // Mock data if no API key or fetch fails
            if (!weather) {
                setWeather({
                    temp: 72,
                    feels_like: 70,
                    humidity: 45,
                    wind: 8,
                    condition: "sunny",
                    description: "Clear skies",
                    city: city
                });
            }

            setLoading(false);
        };

        fetchWeather();
    }, [city, apiKey]);

    if (loading) {
        return (
            <GlassCard className="p-4 animate-pulse">
                <div className="h-20 bg-white/5 rounded-lg" />
            </GlassCard>
        );
    }

    const WeatherIcon = weatherIcons[weather?.condition] || Sun;

    if (compact) {
        return (
            <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
                <WeatherIcon className="w-5 h-5 text-yellow-400" />
                <span className="text-lg font-bold text-white">{weather?.temp}°F</span>
                <span className="text-xs text-gray-400">{weather?.city}</span>
            </div>
        );
    }

    return (
        <GlassCard className="p-0 overflow-hidden" hover={false}>
            {/* Background Gradient based on weather */}
            <div className={`absolute inset-0 opacity-20 ${weather?.condition === 'sunny' || weather?.condition === 'clear'
                    ? 'bg-gradient-to-br from-yellow-500 to-orange-500'
                    : weather?.condition === 'rain' || weather?.condition === 'drizzle'
                        ? 'bg-gradient-to-br from-blue-600 to-gray-700'
                        : 'bg-gradient-to-br from-gray-500 to-blue-600'
                }`} />

            <div className="relative p-5">
                {/* Location */}
                <div className="flex items-center gap-2 mb-4">
                    <MapPin className="w-4 h-4 text-purple-400" />
                    <span className="text-sm text-gray-400">{weather?.city}</span>
                </div>

                {/* Main Weather */}
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <motion.p
                            className="text-5xl font-bold text-white"
                            initial={{ scale: 0.5 }}
                            animate={{ scale: 1 }}
                        >
                            {weather?.temp}°
                        </motion.p>
                        <p className="text-sm text-gray-400 capitalize">{weather?.description}</p>
                    </div>
                    <motion.div
                        animate={{
                            rotate: weather?.condition === 'sunny' ? [0, 10, -10, 0] : 0,
                            y: weather?.condition === 'rain' ? [0, -5, 0] : 0
                        }}
                        transition={{ duration: 3, repeat: Infinity }}
                    >
                        <WeatherIcon className="w-16 h-16 text-yellow-400" />
                    </motion.div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="text-center p-2 rounded-lg bg-white/5">
                        <Thermometer className="w-4 h-4 text-red-400 mx-auto mb-1" />
                        <p className="text-xs text-gray-400">Feels Like</p>
                        <p className="text-sm font-bold text-white">{weather?.feels_like}°</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-white/5">
                        <Droplets className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                        <p className="text-xs text-gray-400">Humidity</p>
                        <p className="text-sm font-bold text-white">{weather?.humidity}%</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-white/5">
                        <Wind className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                        <p className="text-xs text-gray-400">Wind</p>
                        <p className="text-sm font-bold text-white">{weather?.wind} mph</p>
                    </div>
                </div>
            </div>
        </GlassCard>
    );
}
