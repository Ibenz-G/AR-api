Feature: Rankings follow the weather forecast
  As a user
  I want the score and the reasoning to reflect the forecast
  So that I can trust the ranking

  The feature has no scoring rules, so the tests do not check exact scores. We
  just compare based on common sense, for example skiing scores higher on a
  snowy day than on a warm day.

  Days not listed in a scenario are mild: overcast, 12°C, dry, light wind.

  Background:
    Given Open-Meteo knows these places:
      | name      | region       | country      |
      | Zermatt   | Valais       | Switzerland  |
      | Madrid    | Madrid       | Spain        |
      | Cape Town | Western Cape | South Africa |
    And Open-Meteo has a 7-day forecast starting on 2027-01-11

  @AC3
  Scenario: Skiing scores higher on a snowy day than on a warm day
    Given Open-Meteo forecasts this weather for "Zermatt":
      | date       | sky        | high °C | low °C | snowfall cm |
      | 2027-01-11 | heavy snow | -4      | -11    | 25          |
      | 2027-01-12 | clear      | 18      | 9      | 0           |
    When I request activity rankings for "Zermatt"
    Then "Skiing" scores higher on 2027-01-11 than on 2027-01-12

  @AC3
  Scenario: Skiing ranks above outdoor sightseeing on a snowy day
    Given Open-Meteo forecasts this weather for "Zermatt":
      | date       | sky        | high °C | low °C | snowfall cm |
      | 2027-01-11 | heavy snow | -4      | -11    | 25          |
    When I request activity rankings for "Zermatt"
    Then "Skiing" ranks above "Outdoor Sightseeing" on 2027-01-11

  @AC3
  Scenario: Outdoor sightseeing ranks above indoor sightseeing on a clear, mild day
    Given Open-Meteo forecasts this weather for "Madrid":
      | date       | sky   | high °C | low °C | rain mm | wind km/h |
      | 2027-01-11 | clear | 22      | 12     | 0       | 8         |
    When I request activity rankings for "Madrid"
    Then "Outdoor Sightseeing" ranks above "Indoor Sightseeing" on 2027-01-11

  @AC3
  Scenario: Indoor sightseeing ranks above outdoor sightseeing on a day of heavy rain
    Given Open-Meteo forecasts this weather for "Madrid":
      | date       | sky        | high °C | low °C | rain mm | wind km/h |
      | 2027-01-11 | heavy rain | 11      | 7      | 35      | 20        |
    When I request activity rankings for "Madrid"
    Then "Indoor Sightseeing" ranks above "Outdoor Sightseeing" on 2027-01-11

  @AC3
  Scenario: Surfing scores higher on a dry day with light wind than in a storm
    Given Open-Meteo forecasts this weather for "Cape Town":
      | date       | sky           | high °C | low °C | rain mm | wind km/h |
      | 2027-01-11 | partly cloudy | 22      | 15     | 0       | 15        |
      | 2027-01-12 | thunderstorm  | 14      | 10     | 30      | 90        |
    When I request activity rankings for "Cape Town"
    Then "Surfing" scores higher on 2027-01-11 than on 2027-01-12

  @AC3
  Scenario: Each day is ranked on its own weather
    Given Open-Meteo forecasts this weather for "Zermatt":
      | date       | sky        | high °C | low °C | snowfall cm |
      | 2027-01-11 | heavy snow | -4      | -11    | 25          |
      | 2027-01-12 | clear      | 20      | 10     | 0           |
    When I request activity rankings for "Zermatt"
    Then "Skiing" ranks above "Outdoor Sightseeing" on 2027-01-11
    And "Outdoor Sightseeing" ranks above "Skiing" on 2027-01-12

  @AC4
  Scenario Outline: The reasoning for <activity> refers to the <factor>
    Given Open-Meteo forecasts this weather for "Cape Town":
      | date       | sky   | high °C | low °C | rain mm | snowfall cm | wind km/h |
      | 2027-01-11 | <sky> | <high>  | <low>  | <rain>  | <snowfall>  | <wind>    |
    When I request activity rankings for "Cape Town"
    Then the reasoning for "<activity>" on 2027-01-11 mentions "<factor>"

    Examples:
      | activity           | factor | sky        | high | low | rain | snowfall | wind |
      | Skiing             | snow   | heavy snow | -4   | -11 | 0    | 25       | 10   |
      | Indoor Sightseeing | rain   | heavy rain | 11   | 7   | 35   | 0        | 20   |
      | Surfing            | wind   | clear      | 18   | 12  | 0    | 0        | 90   |

  @AC2 @AC4
  Scenario: The reasoning uses the temperature from the Open-Meteo forecast
    Given Open-Meteo forecasts this weather for "Madrid":
      | date       | sky   | high °C | low °C | rain mm |
      | 2027-01-11 | clear | 22      | 12     | 0       |
    When I request activity rankings for "Madrid"
    Then the reasoning for "Outdoor Sightseeing" on 2027-01-11 mentions "22"
