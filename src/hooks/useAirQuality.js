import { useCallback, useEffect, useState } from 'react';
import {
  PRESET_CITIES,
  fetchAirQualityByCoords,
  searchCityAirQuality,
} from '../services/aqiService.js';
import { sanitizeInput } from '../utils/security.js';

const INITIAL_TELEMETRY = {
  city: 'New Delhi, India',
  aqi: 268,
  pm25: 184.2,
  pm10: 276.0,
  no2: 52.4,
  o3: 31.8,
  source: 'Loading live telemetry...',
  updatedAt: '--:--',
};

/**
 * Custom hook encapsulating city telemetry fetching, search, and error state.
 */
export function useAirQuality() {
  const [cityQuery, setCityQuery] = useState('');
  const [telemetry, setTelemetry] = useState(INITIAL_TELEMETRY);
  const [aqiError, setAqiError] = useState('');
  const [loadingAqi, setLoadingAqi] = useState(false);

  const loadPresetCity = useCallback(async (preset) => {
    setLoadingAqi(true);
    setAqiError('');
    const result = await fetchAirQualityByCoords(
      preset.lat,
      preset.lon,
      `${preset.name}, ${preset.country}`
    );
    setTelemetry(result);
    setLoadingAqi(false);
  }, []);

  useEffect(() => {
    loadPresetCity(PRESET_CITIES[0]);
  }, [loadPresetCity]);

  const handleCitySearch = useCallback(
    async (e) => {
      e.preventDefault();
      const cleaned = sanitizeInput(cityQuery);
      if (!cleaned) {
        setAqiError('Please enter a city name.');
        return;
      }
      setLoadingAqi(true);
      setAqiError('');
      try {
        const result = await searchCityAirQuality(cleaned);
        setTelemetry(result);
      } catch (err) {
        setAqiError(err.message);
      } finally {
        setLoadingAqi(false);
      }
    },
    [cityQuery]
  );

  return {
    cityQuery,
    setCityQuery,
    telemetry,
    aqiError,
    loadingAqi,
    loadPresetCity,
    handleCitySearch,
  };
}
