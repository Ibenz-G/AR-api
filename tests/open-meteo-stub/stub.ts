import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import { DAILY_VARIABLES, addDays, mildDay, type DayWeather } from './weather';

// Stand-in for the two Open-Meteo endpoints the service needs:
//   GET /v1/search    geocoding-api.open-meteo.com
//   GET /v1/forecast  api.open-meteo.com

export type Api = 'geocoding' | 'forecast';

export interface StubPlace {
  id: number;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

const COUNTRY_CODES: Record<string, string> = {
  'South Africa': 'ZA',
  'United States': 'US',
  Netherlands: 'NL',
  Brazil: 'BR',
  France: 'FR',
  Switzerland: 'CH',
  Spain: 'ES',
};

export class OpenMeteoStub {
  private server?: http.Server;
  private places: StubPlace[] = [];
  private weekStart = '2027-01-11';
  private days = new Map<string, Partial<DayWeather>>();
  private unavailable = new Set<Api>();
  private forecastLength?: number;

  start(port: number): Promise<void> {
    this.server = http.createServer((req, res) => this.handle(req, res));
    return new Promise((resolve, reject) => {
      this.server!.once('error', reject);
      this.server!.listen(port, resolve);
    });
  }

  stop(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.server) return resolve();
      this.server.close(() => resolve());
      this.server.closeAllConnections();
    });
  }

  reset(): void {
    this.places = [];
    this.weekStart = '2027-01-11';
    this.days.clear();
    this.unavailable.clear();
    this.forecastLength = undefined;
  }

  setPlaces(places: Array<Pick<StubPlace, 'name' | 'region' | 'country'>>): void {
    this.places = places.map((place, i) => ({ ...place, id: 1000 + i, latitude: 10 + i, longitude: 20 + i }));
  }

  setWeekStart(date: string): void {
    this.weekStart = date;
  }

  setDay(placeName: string, date: string, weather: Partial<DayWeather>): void {
    this.days.set(`${placeName}|${date}`, weather);
  }

  setUnavailable(api: Api): void {
    this.unavailable.add(api);
  }

  setForecastLength(days: number): void {
    this.forecastLength = days;
  }

  hasPlace(name: string): boolean {
    return this.places.some((place) => place.name === name);
  }

  private handle(req: IncomingMessage, res: ServerResponse): void {
    const url = new URL(req.url ?? '/', 'http://stub');
    const api: Api | undefined = url.pathname === '/v1/search' ? 'geocoding' : url.pathname === '/v1/forecast' ? 'forecast' : undefined;
    if (!api) return this.send(res, 404, { error: true, reason: 'Not found' });
    if (this.unavailable.has(api)) return this.send(res, 500, { error: true, reason: 'Internal server error' });
    if (api === 'geocoding') return this.search(url.searchParams, res);
    return this.forecast(url.searchParams, res);
  }

  private send(res: ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
  }

  // Open-Meteo search rules: under 2 characters no results, 2 characters
  // exact match, 3 or more prefix match, ignoring case and accents.
  // No results means no "results" key.
  private search(params: URLSearchParams, res: ServerResponse): void {
    const term = fold(params.get('name') ?? '');
    const count = Number(params.get('count') ?? 10);
    const found = this.places
      .filter((place) => {
        const name = fold(place.name);
        return term.length >= 3 ? name.startsWith(term) : term.length === 2 && name === term;
      })
      .slice(0, count)
      .map((place) => ({
        id: place.id,
        name: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
        elevation: 0,
        feature_code: 'PPL',
        country_code: COUNTRY_CODES[place.country] ?? 'ZZ',
        timezone: 'GMT',
        country: place.country,
        admin1: place.region,
      }));
    this.send(res, 200, found.length > 0 ? { results: found, generationtime_ms: 0.4 } : { generationtime_ms: 0.4 });
  }

  private forecast(params: URLSearchParams, res: ServerResponse): void {
    const latitude = Number(params.get('latitude'));
    const longitude = Number(params.get('longitude'));
    const place = this.places.find((p) => Math.abs(p.latitude - latitude) < 0.01 && Math.abs(p.longitude - longitude) < 0.01);
    const forecastDays = this.forecastLength ?? Number(params.get('forecast_days') ?? 7);
    const week: DayWeather[] = Array.from({ length: forecastDays }, (_, i) => {
      const date = addDays(this.weekStart, i);
      return { ...mildDay(date), ...(place ? this.days.get(`${place.name}|${date}`) : undefined) };
    });

    const requested = params
      .getAll('daily')
      .flatMap((value) => value.split(','))
      .filter(Boolean);
    const unknown = requested.find((name) => !DAILY_VARIABLES[name]);
    if (unknown) {
      return this.send(res, 400, { error: true, reason: `Cannot initialize ForecastVariableDaily from invalid String value ${unknown} for key daily` });
    }

    const body: Record<string, unknown> = {
      latitude,
      longitude,
      generationtime_ms: 0.2,
      utc_offset_seconds: 0,
      timezone: params.get('timezone') ?? 'GMT',
      timezone_abbreviation: 'GMT',
      elevation: 0,
    };
    if (requested.length > 0) {
      const units: Record<string, string> = { time: 'iso8601' };
      const daily: Record<string, Array<number | string | null>> = { time: week.map((d) => d.date) };
      for (const name of requested) {
        units[name] = DAILY_VARIABLES[name]!.unit;
        daily[name] = week.map((d) => DAILY_VARIABLES[name]!.value(d));
      }
      body.daily_units = units;
      body.daily = daily;
    }
    this.send(res, 200, body);
  }
}
