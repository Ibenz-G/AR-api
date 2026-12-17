@assumption
Feature: Errors a front end can show to the user
  As a user
  I want a clear message when my request cannot be answered
  So that I know what went wrong and can try again

  The acceptance criteria do not mention errors, so these scenarios are
  assumptions.

  Background:
    Given Open-Meteo knows these places:
      | name      | region       | country      |
      | Cape Town | Western Cape | South Africa |

  Scenario: No city is given
    When I request activity rankings without a city
    Then the request fails with status 400
    And the response has an error message

  Scenario: The city is blank
    When I request activity rankings for "   "
    Then the request fails with status 400
    And the response has an error message

  Scenario: No place matches the name
    When I request activity rankings for "Qqxzy"
    Then the request fails with status 404
    And the response has an error message

  Scenario Outline: Text shorter than 3 characters matches no place (<text>)
    When I request activity rankings for "<text>"
    Then the request fails with status 404
    And the response has an error message

    Examples:
      | text |
      | C    |
      | Ca   |

  Scenario: Text from the middle or end of a name matches no place
    When I request activity rankings for "Town"
    Then the request fails with status 404
    And the response has an error message

  Scenario Outline: The Open-Meteo <api> API is unavailable
    Given the Open-Meteo <api> API is unavailable
    When I request activity rankings for "Cape Town"
    Then the request fails with status 502
    And the response has an error message
    And the response contains no rankings

    Examples:
      | api       |
      | geocoding |
      | forecast  |

  Scenario: Open-Meteo returns fewer than 7 days
    Given the Open-Meteo forecast only has 5 days
    When I request activity rankings for "Cape Town"
    Then the request fails with status 502
    And the response has an error message
    And the response contains no rankings
