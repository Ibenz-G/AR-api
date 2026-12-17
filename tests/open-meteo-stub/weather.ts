// WMO weather codes as listed in the Open-Meteo docs
export const SKY_CODES: Record<string, number> = {
  clear: 0,
  'partly cloudy': 2,
  overcast: 3,
  fog: 45,
  'light rain': 61,
  rain: 63,
  'heavy rain': 65,
  'light snow': 71,
  snow: 73,
  'heavy snow': 75,
  thunderstorm: 95,
};

export interface DayWeather {
  date: string;
  sky: string;
  highC: number;
  lowC: number;
  rainMm: number;
  snowfallCm: number;
  windKmh: number;
}

export function mildDay(date: string): DayWeather {
  return { date, sky: 'overcast', highC: 12, lowC: 6, rainMm: 0, snowfallCm: 0, windKmh: 10 };
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const wet = (d: DayWeather) => d.rainMm > 0 || d.snowfallCm > 0;

type Variable = { unit: string; value: (d: DayWeather) => number | string | null };

// Daily variables the stub can serve, with Open-Meteo names and units.
export const DAILY_VARIABLES: Record<string, Variable> = {
  weather_code: { unit: 'wmo code', value: (d) => SKY_CODES[d.sky] ?? 3 },
  temperature_2m_max: { unit: '°C', value: (d) => d.highC },
  temperature_2m_min: { unit: '°C', value: (d) => d.lowC },
  temperature_2m_mean: { unit: '°C', value: (d) => round1((d.highC + d.lowC) / 2) },
  apparent_temperature_max: { unit: '°C', value: (d) => d.highC },
  apparent_temperature_min: { unit: '°C', value: (d) => d.lowC },
  apparent_temperature_mean: { unit: '°C', value: (d) => round1((d.highC + d.lowC) / 2) },
  // Open-Meteo: 7 cm of snow is about 10 mm of precipitation
  precipitation_sum: { unit: 'mm', value: (d) => round1(d.rainMm + d.snowfallCm / 0.7) },
  rain_sum: { unit: 'mm', value: (d) => d.rainMm },
  showers_sum: { unit: 'mm', value: () => 0 },
  snowfall_sum: { unit: 'cm', value: (d) => d.snowfallCm },
  precipitation_hours: { unit: 'h', value: (d) => (wet(d) ? 8 : 0) },
  precipitation_probability_max: { unit: '%', value: (d) => (wet(d) ? 95 : 5) },
  precipitation_probability_mean: { unit: '%', value: (d) => (wet(d) ? 80 : 2) },
  precipitation_probability_min: { unit: '%', value: (d) => (wet(d) ? 60 : 0) },
  wind_speed_10m_max: { unit: 'km/h', value: (d) => d.windKmh },
  wind_gusts_10m_max: { unit: 'km/h', value: (d) => round1(d.windKmh * 1.6) },
  wind_direction_10m_dominant: { unit: '°', value: () => 225 },
  sunrise: { unit: 'iso8601', value: (d) => `${d.date}T07:30` },
  sunset: { unit: 'iso8601', value: (d) => `${d.date}T17:30` },
  daylight_duration: { unit: 's', value: () => 36000 },
  sunshine_duration: { unit: 's', value: (d) => (d.sky === 'clear' ? 34000 : d.sky === 'partly cloudy' ? 20000 : 1800) },
  uv_index_max: { unit: '', value: (d) => (d.sky === 'clear' ? 6 : 2) },
  uv_index_clear_sky_max: { unit: '', value: () => 6 },
  shortwave_radiation_sum: { unit: 'MJ/m²', value: (d) => (d.sky === 'clear' ? 18 : 6) },
  et0_fao_evapotranspiration: { unit: 'mm', value: () => 1.5 },
  // the real forecast accepts wave variables but returns no values for them
  wave_height_max: { unit: 'undefined', value: () => null },
  wind_wave_height_max: { unit: 'undefined', value: () => null },
  swell_wave_height_max: { unit: 'undefined', value: () => null },
};
