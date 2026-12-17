import { World, setWorldConstructor } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { OpenMeteoStub } from '../open-meteo-stub/stub';
import { config } from './config';

export const openMeteo = new OpenMeteoStub();

export interface Ranking {
  date: string;
  activity: string;
  score: number;
  reasoning: string;
}

export interface Place {
  name: string;
  region: string;
  country: string;
}

interface ApiResponse {
  status: number;
  text: string;
  body: any;
}

export class ApiWorld extends World {
  readonly openMeteo = openMeteo;
  private lastResponse?: ApiResponse;
  private noResponse?: string;

  async requestRankings(query: Record<string, string>): Promise<void> {
    const url = `${config.apiBaseUrl}${config.rankingsPath}?${new URLSearchParams(query)}`;
    this.lastResponse = undefined;
    this.noResponse = undefined;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(config.requestTimeoutMs) });
      const text = await res.text();
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        body = undefined;
      }
      this.lastResponse = { status: res.status, text, body };
    } catch (error) {
      const cause = (error as { cause?: { code?: string } }).cause?.code ?? (error as Error).message;
      this.noResponse = `No response from GET ${url} (${cause})`;
    }
  }

  get response(): ApiResponse {
    if (this.noResponse) throw new Error(this.noResponse);
    assert.ok(this.lastResponse, 'No request was sent in this scenario');
    return this.lastResponse;
  }

  get rankings(): Ranking[] {
    const { status, body, text } = this.response;
    assert.equal(status, 200, `Expected HTTP 200 but got ${status}: ${text}`);
    assert.ok(Array.isArray(body?.rankings) && body.rankings.length > 0, `Expected a list of rankings but got: ${text}`);
    return body.rankings;
  }

  get matches(): Place[] {
    const { status, body, text } = this.response;
    assert.equal(status, 200, `Expected HTTP 200 but got ${status}: ${text}`);
    assert.ok(Array.isArray(body?.matches), `Expected a "matches" list but got: ${text}`);
    return body.matches;
  }

  ranking(activity: string, date: string): Ranking {
    const found = this.rankings.find((r) => r.activity === activity && r.date === date);
    assert.ok(found, `No ranking for "${activity}" on ${date}`);
    return found;
  }
}

setWorldConstructor(ApiWorld);
