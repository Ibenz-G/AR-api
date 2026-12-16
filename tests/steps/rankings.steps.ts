import { Then, When, type DataTable } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { ApiWorld, Place, Ranking } from '../support/world';

const label = (place: Place) => `${place.name}, ${place.region}, ${place.country}`;

function groupByDate(rankings: Ranking[]): Map<string, Ranking[]> {
  const groups = new Map<string, Ranking[]>();
  for (const ranking of rankings) groups.set(ranking.date, [...(groups.get(ranking.date) ?? []), ranking]);
  return groups;
}

When('I request activity rankings for {string}', async function (this: ApiWorld, city: string) {
  await this.requestRankings({ city });
});

When('I request activity rankings without a city', async function (this: ApiWorld) {
  await this.requestRankings({});
});

Then('I receive activity rankings for {string}', function (this: ApiWorld, expected: string) {
  const { location } = this.response.body;
  assert.ok(this.rankings && location, `Expected rankings with a location but got: ${this.response.text}`);
  assert.equal(label(location), expected);
});

Then('I receive these possible matches:', function (this: ApiWorld, table: DataTable) {
  const expected = (table.hashes() as unknown as Place[]).map(label).sort();
  assert.deepEqual(this.matches.map(label).sort(), expected);
});

Then('the response contains no rankings', function (this: ApiWorld) {
  assert.equal(this.response.body?.rankings, undefined, 'Expected no rankings for a partial name');
});

Then('the rankings cover these dates in order:', function (this: ApiWorld, table: DataTable) {
  const listed = this.rankings.map((r) => r.date);
  assert.deepEqual(listed, [...listed].sort(), 'The rankings are not sorted by date');
  assert.deepEqual([...new Set(listed)], table.raw().flat());
});

Then('every date has exactly one ranking for each of these activities:', function (this: ApiWorld, table: DataTable) {
  const expected = table.raw().flat().sort();
  for (const [date, rankings] of groupByDate(this.rankings)) {
    assert.deepEqual(rankings.map((r) => r.activity).sort(), expected, `Activities on ${date}`);
  }
});

Then('the rankings for each date are ordered from the highest score to the lowest', function (this: ApiWorld) {
  for (const [date, rankings] of groupByDate(this.rankings)) {
    const scores = rankings.map((r) => r.score);
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a), `Order of scores on ${date}`);
  }
});

Then('every ranking has a date, an activity name, a score and a reasoning', function (this: ApiWorld) {
  for (const ranking of this.rankings) {
    const where = JSON.stringify(ranking);
    assert.match(String(ranking.date), /^\d{4}-\d{2}-\d{2}$/, `date in ${where}`);
    assert.ok(typeof ranking.activity === 'string' && ranking.activity.trim() !== '', `activity in ${where}`);
    assert.equal(typeof ranking.score, 'number', `score in ${where}`);
    assert.ok(typeof ranking.reasoning === 'string' && ranking.reasoning.trim() !== '', `reasoning in ${where}`);
  }
});

Then('{string} scores higher on {word} than on {word}', function (this: ApiWorld, activity: string, better: string, worse: string) {
  const high = this.ranking(activity, better).score;
  const low = this.ranking(activity, worse).score;
  assert.ok(high > low, `${activity} scored ${high} on ${better} and ${low} on ${worse}`);
});

Then('{string} ranks above {string} on {word}', function (this: ApiWorld, higher: string, lower: string, date: string) {
  const first = this.ranking(higher, date).score;
  const second = this.ranking(lower, date).score;
  assert.ok(first > second, `On ${date} ${higher} scored ${first} and ${lower} scored ${second}`);
});

Then('the reasoning for {string} on {word} mentions {string}', function (this: ApiWorld, activity: string, date: string, text: string) {
  const { reasoning } = this.ranking(activity, date);
  assert.ok(reasoning.toLowerCase().includes(text.toLowerCase()), `Reasoning was "${reasoning}"`);
});

Then('the request fails with status {int}', function (this: ApiWorld, status: number) {
  assert.equal(this.response.status, status, `Response body: ${this.response.text}`);
});

Then('the response has an error message', function (this: ApiWorld) {
  const message = this.response.body?.error;
  assert.ok(typeof message === 'string' && message.trim() !== '', `Expected {"error": "<message>"} but got: ${this.response.text}`);
});
