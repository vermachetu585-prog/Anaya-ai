/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Sun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  CloudSnow,
  Wind,
  Droplets,
  Gauge,
  MapPin,
  RefreshCw,
  Activity,
  X,
  Thermometer,
} from 'lucide-react';

export interface WeatherData {
  city: string;
  latitude: number;
  longitude: number;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  pressure: number;
  weatherCode: number;
  condition: string;
  isDay: boolean;
  updatedAt: string;
}

const PRESET_CITIES = [
  { name: 'Current Location', lat: null, lon: null },
  { name: 'New Delhi', lat: 28.6139, lon: 77.2090 },
  { name: 'Mumbai', lat: 19.0760, lon: 72.8777 },
  { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  { name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
  { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
  { name: 'London', lat: 51.5074, lon: -0.1278 },
  { name: 'New York', lat: 40.7128, lon: -74.0060 },
];

function decodeWmoWeatherCode(code: number): { condition: string; type: 'sun' | 'cloud' | 'rain' | 'storm' | 'fog' | 'snow' } {
  if (code === 0) return { condition: 'Clear Sky', type: 'sun' };
  if (code >= 1 && code <= 3) return { condition: 'Partly Cloudy', type: 'cloud' };
  if (code >= 45 && code <= 48) return { condition: 'Foggy / Mist', type: 'fog' };
  if ((code >= 51 && code <= 55) || (code >= 61 && code <= 65) || (code >= 80 && code <= 82))
    return { condition: 'Rain Shower', type: 'rain' };
  if (code >= 71 && code <= 77) return { condition: 'Snowfall', type: 'snow' };
  if (code >= 95 && code <= 99) return { condition: 'Thunderstorm', type: 'storm' };
  return { condition: 'Overcast', type: 'cloud' };
}

interface WeatherSensorProps {
  onWeatherUpdate?: (data: WeatherData) => void;
}

export const WeatherSensor: React.FC<WeatherSensorProps> = ({ onWeatherUpdate }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [selectedCity, setSelectedCity] = useState('New Delhi');

  const fetchWeather = useCallback(async (lat: number, lon: number, cityName: string) => {
    setLoading(true);
    setError(null);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,surface_pressure`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Sensor telemetry unreachable');
      const data = await res.json();

      const current = data.current;
      const { condition } = decodeWmoWeatherCode(current.weather_code);

      const payload: WeatherData = {
        city: cityName,
        latitude: lat,
        longitude: lon,
        temperature: Math.round(current.temperature_2m),
        feelsLike: Math.round(current.apparent_temperature),
        humidity: current.relative_humidity_2m,
        windSpeed: Math.round(current.wind_speed_10m),
        pressure: Math.round(current.surface_pressure),
        weatherCode: current.weather_code,
        condition,
        isDay: current.is_day === 1,
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setWeather(payload);
      onWeatherUpdate?.(payload);
    } catch (err: any) {
      setError(err?.message || 'Sensor read error');
    } finally {
      setLoading(false);
    }
  }, [onWeatherUpdate]);

  const loadCity = useCallback((cityName: string) => {
    setSelectedCity(cityName);
    if (cityName === 'Current Location') {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            fetchWeather(pos.coords.latitude, pos.coords.longitude, 'Live GPS Location');
          },
          () => {
            // Default to New Delhi if location permission denied
            fetchWeather(28.6139, 77.2090, 'New Delhi (Default)');
          }
        );
      } else {
        fetchWeather(28.6139, 77.2090, 'New Delhi');
      }
    } else {
      const found = PRESET_CITIES.find((c) => c.name === cityName);
      if (found && found.lat !== null && found.lon !== null) {
        fetchWeather(found.lat, found.lon, found.name);
      }
    }
  }, [fetchWeather]);

  // Initial load
  useEffect(() => {
    // Attempt GPS first, fallback to New Delhi
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSelectedCity('Current Location');
          fetchWeather(pos.coords.latitude, pos.coords.longitude, 'Your Location');
        },
        () => {
          loadCity('New Delhi');
        },
        { timeout: 5000 }
      );
    } else {
      loadCity('New Delhi');
    }
  }, [fetchWeather, loadCity]);

  // Auto-refresh sensor every 5 minutes
  useEffect(() => {
    const timer = setInterval(() => {
      if (weather) {
        fetchWeather(weather.latitude, weather.longitude, weather.city);
      }
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [weather, fetchWeather]);

  const getWeatherIcon = (type: string, isDay: boolean, sizeClass = 'w-4 h-4') => {
    switch (type) {
      case 'sun':
        return <Sun className={`${sizeClass} text-amber-400`} />;
      case 'rain':
        return <CloudRain className={`${sizeClass} text-sky-400`} />;
      case 'storm':
        return <CloudLightning className={`${sizeClass} text-yellow-300 animate-pulse`} />;
      case 'fog':
        return <CloudFog className={`${sizeClass} text-neutral-300`} />;
      case 'snow':
        return <CloudSnow className={`${sizeClass} text-cyan-200`} />;
      default:
        return isDay ? (
          <Cloud className={`${sizeClass} text-slate-300`} />
        ) : (
          <Cloud className={`${sizeClass} text-indigo-300`} />
        );
    }
  };

  const weatherType = weather ? decodeWmoWeatherCode(weather.weatherCode).type : 'cloud';

  return (
    <>
      {/* Sleek Header Sensor Pill */}
      <button
        onClick={() => setIsOpenModal(true)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-900/90 border border-neutral-300 dark:border-neutral-800 hover:border-cyan-500/50 hover:bg-neutral-200 dark:hover:bg-neutral-800/80 transition-all text-neutral-800 dark:text-neutral-200 text-xs cursor-pointer group shadow-xs"
        title="Open Real-time Atmospheric Weather Sensor"
      >
        {/* Pulsing Green Sensor Live Dot */}
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>

        {weather ? (
          <div className="flex items-center gap-1.5">
            {getWeatherIcon(weatherType, weather.isDay, 'w-3.5 h-3.5')}
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">{weather.temperature}°C</span>
            <span className="hidden md:inline text-neutral-600 dark:text-neutral-400">• {weather.condition}</span>
            <span className="hidden lg:inline text-neutral-500 dark:text-neutral-500">({weather.city})</span>
          </div>
        ) : loading ? (
          <div className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
            <RefreshCw className="w-3 h-3 animate-spin text-cyan-500 dark:text-cyan-400" />
            <span>Connecting Sensor...</span>
          </div>
        ) : (
          <span className="text-neutral-600 dark:text-neutral-400">Weather Sensor</span>
        )}
      </button>

      {/* Expanded Real-time Sensor HUD Modal */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl overflow-hidden text-neutral-900 dark:text-neutral-100">
            {/* Ambient Background Glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Modal Header */}
            <div className="relative flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-600 dark:text-cyan-400">
                  <Activity className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                    Atmospheric Weather Sensor
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-semibold tracking-wider uppercase">
                      Live Telemetry
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">Real-time environmental sensor data</p>
                </div>
              </div>

              <button
                onClick={() => setIsOpenModal(false)}
                className="p-1.5 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* City Preset Switcher */}
            <div className="relative my-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" /> Sensor Station Location
                </span>
                <button
                  onClick={() => weather && fetchWeather(weather.latitude, weather.longitude, weather.city)}
                  disabled={loading}
                  className="flex items-center gap-1 text-[11px] text-cyan-600 dark:text-cyan-400 hover:underline disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh Sensor</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PRESET_CITIES.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => loadCity(c.name)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      selectedCity === c.name
                        ? 'bg-cyan-500 text-neutral-950 font-bold shadow-md shadow-cyan-500/20'
                        : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800 border border-neutral-300 dark:border-neutral-700/60'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Error notice */}
            {error && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs">
                ⚠️ {error}
              </div>
            )}

            {/* Primary Telemetry Display */}
            {weather && (
              <div className="relative space-y-4">
                {/* Big Temperature Hero Box */}
                <div className="p-5 rounded-2xl bg-gradient-to-tr from-neutral-100 via-white to-neutral-100 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-950 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between shadow-xs">
                  <div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium mb-1 flex items-center gap-1.5">
                      <Thermometer className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      Ambient Temperature
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold text-neutral-900 dark:text-neutral-50 tracking-tight">
                        {weather.temperature}°C
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                        Feels like {weather.feelsLike}°C
                      </span>
                    </div>
                    <div className="text-xs text-cyan-700 dark:text-cyan-300 font-medium mt-1">
                      {weather.condition} • {weather.isDay ? 'Daytime' : 'Night'}
                    </div>
                  </div>

                  <div className="p-4 bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 rounded-2xl">
                    {getWeatherIcon(weatherType, weather.isDay, 'w-10 h-10')}
                  </div>
                </div>

                {/* Sensor Grid (Humidity, Wind, Pressure, Coordinates) */}
                <div className="grid grid-cols-3 gap-3">
                  {/* Humidity */}
                  <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950/70 border border-neutral-200 dark:border-neutral-800/80">
                    <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-xs mb-1.5">
                      <Droplets className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
                      <span>Humidity</span>
                    </div>
                    <div className="text-lg font-bold text-neutral-900 dark:text-neutral-100">{weather.humidity}%</div>
                    <div className="text-[10px] text-neutral-500">Relative moisture</div>
                  </div>

                  {/* Wind Speed */}
                  <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950/70 border border-neutral-200 dark:border-neutral-800/80">
                    <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-xs mb-1.5">
                      <Wind className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>Wind</span>
                    </div>
                    <div className="text-lg font-bold text-neutral-900 dark:text-neutral-100">{weather.windSpeed} km/h</div>
                    <div className="text-[10px] text-neutral-500">Surface vector</div>
                  </div>

                  {/* Barometric Pressure */}
                  <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-950/70 border border-neutral-200 dark:border-neutral-800/80">
                    <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 text-xs mb-1.5">
                      <Gauge className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                      <span>Pressure</span>
                    </div>
                    <div className="text-lg font-bold text-neutral-900 dark:text-neutral-100">{weather.pressure} hPa</div>
                    <div className="text-[10px] text-neutral-500">Atmospheric</div>
                  </div>
                </div>

                {/* Sensor Metadata & Diagnostics */}
                <div className="flex items-center justify-between pt-2 px-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                    Last telemetry sync: {weather.updatedAt}
                  </span>
                  <span>Sensor Lat: {weather.latitude.toFixed(2)}, Lon: {weather.longitude.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
