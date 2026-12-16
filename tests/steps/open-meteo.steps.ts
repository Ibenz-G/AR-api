import { Given, type DataTable } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Api } from '../open-meteo-stub/stub';
import { SKY_CODES, type DayWeather } from '../open-meteo-stub/weather';
import type { ApiWorld } from '../support/world';

Given('Open-Meteo knows these places:', function (this: ApiWorld, table: DataTable) {
  this.openMeteo.setPlaces(table.hashes() as Array<{ name: string; region: string; country: string }>);
});

Given('Open-Meteo has a 7-day forecast starting on {word}', function (this: ApiWorld, date: string) {
  this.openMeteo.setWeekStart(date);
});

const COLUMNS: Record<string, keyof DayWeather> = {
  'high °C': 'highC',
  'low °C': 'lowC',
  'rain mm': 'rainMm',
  'snowfall cm': 'snowfallCm',
  'wind km/h': 'windKmh',
};

Given('Open-Meteo forecasts this weather for {string}:', function (this: ApiWorld, place: string, table: DataTable) {
  assert.ok(this.openMeteo.hasPlace(place), `"${place}" is not in the list of places for this scenario`);
  for (const { date, sky, ...rest } of table.hashes()) {
    assert.ok(date, 'The weather table needs a date column');
    const day: Partial<DayWeather> = {};
    if (sky !== undefined) {
      assert.ok(sky in SKY_CODES, `Unknown sky "${sky}". Use one of: ${Object.keys(SKY_CODES).join(', ')}`);
      day.sky = sky;
    }
    for (const [column, value] of Object.entries(rest)) {
      const field = COLUMNS[column];
      assert.ok(field, `Unknown weather column "${column}"`);
      (day as Record<string, number>)[field] = Number(value);
    }
    this.openMeteo.setDay(place, date, day);
  }
});

Given('the Open-Meteo {word} API is unavailable', function (this: ApiWorld, api: string) {
  assert.ok(api === 'geocoding' || api === 'forecast', `Unknown Open-Meteo API "${api}"`);
  this.openMeteo.setUnavailable(api as Api);
});

Given('the Open-Meteo forecast only has {int} days', function (this: ApiWorld, days: number) {
  this.openMeteo.setForecastLength(days);
});
