# Activity Ranking API - BDD tests

BDD scenarios and automated tests for the spec: Activity Ranking API - City-Based Weather Forecast Integration 

# Some Facts
- The system under test is the Activity Ranking API. Open-Meteo is the weather provider that the API calls.
- The API does not exist yet, so all scenarios fail. They describe what the API should do once it is built.

## Feature

**Title:** Activity Ranking API - City-Based Weather Forecast Integration

**Description:** As a user, I want to enter a city or town name and receive a ranked list of activities (Skiing, Surfing, Outdoor Sightseeing, Indoor Sightseeing) for the next 7 days, based on weather conditions.

You are testing an API, not a UI, but for the API to be fit for purpose you need to consider the front end user experience.

**Acceptance criteria:**

- The API accepts a city or town name as input.
  - It will also accept a partial name and return a list of possible matches.
- It fetches 7-day weather data using Open-Meteo.
- It ranks each day for each activity based on weather suitability.
- The response includes, per day and per activity:
  - Date
  - Activity name
  - A measure of how suitable the conditions are
  - Reasoning (e.g., "High snowfall expected", "Clear skies and 22°C")

## BDD and TDD

TDD is a developer practice. You write a small failing unit test, write just enough code to pass it, then refactor. BDD grew out of TDD and applies the same idea to the behaviour of a feature. Product, developers and testers agree on examples in plain language (Given/When/Then) before work starts, and those examples become automated acceptance tests. Both encourage writing tests before code, TDD works at unit level and BDD at feature level.

## Approach

The tests treat the API as a black box. They send HTTP requests and check the responses. Open-Meteo is replaced by a local stub so each scenario can set the weather

Each acceptance criteria has a tag:

- `@AC1` Accepts a city or town name: `city_search.feature`
- `@AC1a` Accepts a partial name and returns possible matches: `city_search.feature`
- `@AC2` Fetches 7-day weather data using Open-Meteo: `activity_rankings.feature`, `weather_suitability.feature`
- `@AC3` Ranks each day for each activity by weather suitability: `activity_rankings.feature`, `weather_suitability.feature`
- `@AC4` Response has date, activity name, suitability measure and reasoning: `activity_rankings.feature`, `weather_suitability.feature`

`@assumption` is added to scenarios for behaviour the acceptance criteria do not mention, such as errors

The feature has no scoring rules, so the tests do not check exact scores. We just compare based on logical/common sense, for example skiing scores higher on a snowy day than on a warm day

## Running

Requires Node.js 26 (the current LTS).

```bash
npm install
npm test
```

All scenarios fail on their first `Then` step, because nothing answers the request:

```
Then I receive activity rankings for "Cape Town, Western Cape, South Africa"
  Error: No response from GET http://localhost:3000/activity-rankings?city=Cape+Town (ECONNREFUSED)
```

Once the API exists, we can set `API_BASE_URL`, and the API's Open-Meteo URLs at `http://localhost:4010` or another host

## User experience

for clarity am assuming the following UX and user journeys

- The user enters a city or town name and gets the rankings for the next 7 days. The result says which place it is for, so the user can confirm it is the right one.
- The user enters the start of a name and gets a list of possible places. Each place comes with its region and country, so the user can tell similar names apart. The user then enters the full name of the place they want
- The user types the way they normally would. Letter case does not matter, and names with accents, spaces or hyphens work
- For each day the user gets all four activities, best first, each with a score and a short reason in plain words. No day has an activity missing
- Scores mean the same on every day, so the user can also find the best day for one activity
- When nothing matches, or no name was entered, the user gets a clear message and can try again

- When the weather cannot be fetched, the user is told so and is not shown incomplete rankings

For now, a search by the middle or end of a name finds no place. We can also cover the case where the user cannot choose between two places with the same name.

## API contract

The acceptance criteria define part of the contract:

- The input is a city or town name, full or partial.
- A partial name returns a list of possible matches.
- The output covers the next 7 days and four activities.
- Each entry has a date, an activity name, a measure of suitability and a reasoning.

Since the AC doesn't specify in more details, then for the tests I am assuming we've aligned on the following during discovery:

- The API has one endpoint, `GET /activity-rankings?city=<name>`.
- The same endpoint handles full and partial names. A full name returns rankings, and a partial name returns a list of matches.
- A name is full when it is the same as a place name. Any other text that matches places is partial.
- Rankings come as one list, with an entry for each day and activity.
- The list is sorted by date, then by score from highest to lowest.
- The measure of suitability is a number called `score`. A higher score is better. but the final scale is not decided yet
- The response says which place the rankings are for, so the user can see what was matched
- Each match has a name, region and country, so the user can tell similar places apart and they have the right one
- Errors return 400, 404 or 502 with a message the front end can show.

Rankings response (HTTP 200), 7 days by 4 activities:

```json
{
  "location": { "name": "Cape Town", "region": "Western Cape", "country": "South Africa" },
  "rankings": [
    { "date": "2027-01-11", "activity": "Outdoor Sightseeing", "score": 85, "reasoning": "Clear skies and 22°C" },
    { "date": "2027-01-11", "activity": "Surfing", "score": 60, "reasoning": "Light wind and dry" }
  ]
}
```

Matches response (HTTP 200):

```json
{
  "matches": [
    { "name": "Cape Town", "region": "Western Cape", "country": "South Africa" },
    { "name": "Cape Coral", "region": "Florida", "country": "United States" }
  ]
}
```

Errors: 
- 400 for a missing or blank city 
- 404 when no place matches
- 502 when Open-Meteo fails or returns fewer than 7 days.

## Assumptions

- Activity names are the four from the feature description
- The dates in the response are the dates of the Open-Meteo forecast.
- Reasoning is free text. The tests only look for a keyword, following the examples in the acceptance criteria ("High snowfall expected", "Clear skies and 22°C")... this can be improved if the reasoning has a convention
- Matching ignores letter case
- Text shorter than 3 characters cannot be used to find a place, because the Open-Meteo search needs 3 characters for a partial match.
- Text from the middle or end of a name does not find a place, because the Open-Meteo search only matches the start of a name.

## Open-Meteo dependency

The acceptance criteria require the API to get its weather from Open-Meteo, a third party service. Automated tests should not depend on a real external service, so I looked at three ways to handle it:

- Call the real Open-Meteo in every scenario. This tests the real integration, but the weather changes every day, so no scenario can state an expected ranking. Outages cannot be produced on demand, and every run depends on a third party... X
- Mock Open-Meteo inside the API's code. This is fast, but it needs code that does not exist yet and it skips the API's own HTTP calls. ... X
- Replace Open-Meteo with a stub over HTTP. The API runs unchanged and makes real HTTP calls, and each scenario controls the weather and the failures 

I chose the HTTP stub (`tests/open-meteo-stub/`). It runs on port 4010 and answers the geocoding search (`/v1/search`) and the forecast (`/v1/forecast`) in the same JSON format as Open-Meteo (based on the real API), follows the same search rules, and returns the same error format. Each scenario sets the places and the weather in its `Given` steps.... this might be better handled with contract tests against the real API to catch breaking changes..

While writing the stub I compared it with the real Open-Meteo: the fields of a search result, the search rules for partial and very short names, 7 daily dates, metric units, the GMT default, and the empty wave values

Issues with this approach:

- The stub only serves daily forecast variables in metric units. It ignores timezone, date range and hourly parameters, and it does not support a country after a comma in the search ("Paris, France").
- Scenarios set the sky, temperature, rain, snowfall and wind. Other daily variables return fixed values
- The stub can drift if Open-Meteo changes

## Gaps between the acceptance criteria and Open-Meteo

These came up while writing the scenarios and need a decision from product or development

- The Open-Meteo forecast takes coordinates, not a city name. Looking up a city needs the separate Open-Meteo geocoding API, which the acceptance criteria do not mention. I am assuming the API uses it
- The geocoding search returns nothing for 1 character, only exact matches for 2 characters, and prefix matches from 3 characters. A partial name shorter than 3 characters will not return a list, and the search only matches the start of a name, for example "Town" will not find "Cape Town"
- Several places can share a full name, such as "London". The acceptance criteria do not say which one to rank, or how the user picks one from the list of matches. The tests for now avoid this case
- The forecast gives no wave or swell values. A request for wave height is accepted, but every value comes back empty. Surfing can only be scored from wind, rain and temperature, which says little about some activities like surf, and inland cities will still get a surfing score. Open-Meteo has wave data in a separate Marine API that is not part of the feature. The suite only has two basic surfing scenarios for this reason... for the purpose of this task, I avoided extending the scope for the Marine API
- The forecast has snowfall but does not know if a place has ski slopes, so a snowy city without a ski area can rank high for skiing.. which can be misleading
- "Next 7 days" is not defined. The Open-Meteo 7-day forecast starts today. Its docs say a timezone is required for daily values, but the real API answers in GMT when none is sent. Days then start at GMT midnight, which is not the local day for most places
- "Ranks each day for each activity" can mean ordering activities within a day or vice versa... I created the tests  to check the order within a day, and scores can be compared across days
- The acceptance criteria do not describe the scale of the suitability measure 

## Omissions and trade-offs

- No exact scores are tested because there is no formula. Scoring rules should be covered in unit tests in the implementation once they are defined
- Reasoning text is checked by keyword only
- Not covered: performance, security, authentication, slow or malformed Open-Meteo responses, rate limiting, caching, localisation and units other than metric and other edge cases, but assuming the API has full unit tests coverage against external deps
- Scenarios run one at a time because they share the stub.
- I've written the stub from scratch (with AI) and verified it to keep the setup to `npm install` but we can also use tools like WireMock, etc
