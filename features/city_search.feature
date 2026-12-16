Feature: Search by city or town name
  As a user
  I want to enter a city or town name, or part of one
  So that I get activity rankings for the right place

  Background:
    Given Open-Meteo knows these places:
      | name                   | region                     | country       |
      | Cape Town              | Western Cape               | South Africa  |
      | Cape Coral             | Florida                    | United States |
      | Capelle aan den IJssel | South Holland              | Netherlands   |
      | Zermatt                | Valais                     | Switzerland   |
      | São Paulo              | São Paulo                  | Brazil        |
      | Saint-Tropez           | Provence-Alpes-Côte d'Azur | France        |

  @AC1
  Scenario: A city name returns the rankings for that city
    When I request activity rankings for "Cape Town"
    Then I receive activity rankings for "Cape Town, Western Cape, South Africa"

  @AC1
  Scenario: A town name returns the rankings for that town
    When I request activity rankings for "Zermatt"
    Then I receive activity rankings for "Zermatt, Valais, Switzerland"

  @AC1 @assumption
  Scenario: The name is matched regardless of letter case
    When I request activity rankings for "cape town"
    Then I receive activity rankings for "Cape Town, Western Cape, South Africa"

  @AC1
  Scenario Outline: A name with accents, spaces or hyphens is accepted (<name>)
    When I request activity rankings for "<name>"
    Then I receive activity rankings for "<place>"

    Examples:
      | name         | place                                             |
      | São Paulo    | São Paulo, São Paulo, Brazil                      |
      | Saint-Tropez | Saint-Tropez, Provence-Alpes-Côte d'Azur, France |

  @AC1a
  Scenario: A partial name returns the possible matches and no rankings
    When I request activity rankings for "Cape"
    Then I receive these possible matches:
      | name                   | region        | country       |
      | Cape Town              | Western Cape  | South Africa  |
      | Cape Coral             | Florida       | United States |
      | Capelle aan den IJssel | South Holland | Netherlands   |
    And the response contains no rankings

  @AC1a
  Scenario: A partial name with one candidate still returns a list
    When I request activity rankings for "Zerm"
    Then I receive these possible matches:
      | name    | region | country     |
      | Zermatt | Valais | Switzerland |

  @AC1a @assumption
  Scenario: A partial name is matched regardless of letter case
    When I request activity rankings for "cape"
    Then I receive these possible matches:
      | name                   | region        | country       |
      | Cape Town              | Western Cape  | South Africa  |
      | Cape Coral             | Florida       | United States |
      | Capelle aan den IJssel | South Holland | Netherlands   |

  @AC1 @AC1a
  Scenario: The user picks a place from the matches by entering its full name
    When I request activity rankings for "Cape"
    Then I receive these possible matches:
      | name                   | region        | country       |
      | Cape Town              | Western Cape  | South Africa  |
      | Cape Coral             | Florida       | United States |
      | Capelle aan den IJssel | South Holland | Netherlands   |
    When I request activity rankings for "Cape Coral"
    Then I receive activity rankings for "Cape Coral, Florida, United States"
