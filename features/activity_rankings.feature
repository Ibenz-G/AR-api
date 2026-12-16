Feature: Ranked activities for the next 7 days
  As a user
  I want to receive a ranked list of activities for the next 7 days
  So that I can decide what to do and when

  Background:
    Given Open-Meteo knows these places:
      | name      | region       | country      |
      | Cape Town | Western Cape | South Africa |
    And Open-Meteo has a 7-day forecast starting on 2027-01-11

  @AC2
  Scenario: The rankings cover the 7 days of the Open-Meteo forecast
    When I request activity rankings for "Cape Town"
    Then the rankings cover these dates in order:
      | 2027-01-11 |
      | 2027-01-12 |
      | 2027-01-13 |
      | 2027-01-14 |
      | 2027-01-15 |
      | 2027-01-16 |
      | 2027-01-17 |

  @AC3
  Scenario: Every day ranks all four activities
    When I request activity rankings for "Cape Town"
    Then every date has exactly one ranking for each of these activities:
      | Skiing              |
      | Surfing             |
      | Outdoor Sightseeing |
      | Indoor Sightseeing  |

  @AC3
  Scenario: Activities are listed from most to least suitable for each day
    When I request activity rankings for "Cape Town"
    Then the rankings for each date are ordered from the highest score to the lowest

  @AC4
  Scenario: Every ranking has a date, an activity name, a score and a reasoning
    When I request activity rankings for "Cape Town"
    Then every ranking has a date, an activity name, a score and a reasoning
