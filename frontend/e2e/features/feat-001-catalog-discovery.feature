Feature: FEAT-001 Catalog Discovery
  Shoppers can browse the local laptop catalog, narrow their choices, and open product details.

  @FEAT-001 @FAC-001
  Scenario: A shopper can browse the complete local catalog
    Given the storefront has its six bundled laptops and no active criteria
    When a shopper opens the catalog
    Then all six laptops are listed with their names, brands, and prices in US dollars
    And no separate request is made to retrieve catalog data

  @FEAT-001 @FAC-001
  Scenario Outline: Invalid catalog data blocks release
    Given a release candidate has a catalog containing <defect>
    When the catalog is checked before release
    Then the catalog contract rejects the candidate

    Examples:
      | defect                                         |
      | a product with a price in fractional cents     |
      | two products sharing the same product identity |

  @FEAT-001 @FAC-002
  Scenario: Search, brand, and price narrow results together
    Given a shopper is browsing the six bundled laptops with no active criteria
    When the shopper searches for "14" with leading and trailing spaces
    Then only "Meridian Studio 14", "Alder Go 14", and "Northline Arc 14" are listed
    When the shopper also selects the "Alder" brand and "Under $700"
    Then only "Alder Go 14" is listed
    When the shopper changes only the price range to "$1,000 and up"
    Then no laptops are listed even though some of the laptops matching the name are in that range

  @FEAT-001 @FAC-002
  Scenario Outline: Each boundary price belongs to exactly one displayed range
    Given the catalog contains only the four synthetic boundary laptops priced at $699.99, $700.00, $999.99, and $1,000.00
    And no name or brand criterion is active
    When the shopper selects the "<price range>" price range
    Then the only listed laptop prices are <expected prices>

    Examples:
      | price range   | expected prices    |
      | Under $700    | $699.99            |
      | $700–$999.99  | $700.00 and $999.99 |
      | $1,000 and up | $1,000.00          |

  @FEAT-001 @FAC-002
  Scenario: Removing one chip preserves the other criteria and clearing no results resets them
    Given the shopper has searched for "14" and selected "Alder" and "Under $700" in the bundled catalog
    When the shopper removes the search chip
    Then the search is empty and the brand and price criteria remain selected
    And only "Alder Air 13" and "Alder Go 14" are listed
    When the shopper changes the price range to "$1,000 and up"
    Then the catalog shows that no laptops match
    When the shopper clears search and filters from the no-results message
    Then all six laptops return with no active criteria

  @FEAT-001 @FAC-003
  Scenario: Two different listings open their own details and returning preserves criteria
    Given the shopper has searched for "14" and selected "Alder" and "Under $700" in the bundled catalog
    When the shopper opens "Alder Go 14"
    Then the details show that laptop's name, brand, listing price of $499.00, description, and five specifications
    And "Add to cart" is visible
    When the shopper returns to the catalog in the same session
    Then the same search, brand, and price are selected and only "Alder Go 14" is listed
    When the shopper clears all criteria and opens "Northline Pro 16"
    Then the details show the Northline laptop's own name, brand, listing price of $1,299.00, description, and five specifications
    And "Add to cart" is visible

  @FEAT-001 @FAC-003
  Scenario: An unavailable product link offers a way back to shopping
    Given a shopper has a link to a laptop that is not in the catalog
    When the shopper opens the unavailable product link
    Then the storefront explains that the product was not found and offers a link to browse laptops
    When the shopper follows the browse link
    Then the six bundled laptops are listed

  @FEAT-001 @FAC-004
  Scenario Outline: The catalog and details fit the shopper's screen
    Given the shopper opens the unfiltered bundled catalog on a <viewport>
    Then the filters and cards are arranged with <listing layout>
    And the search, brand, price, clear, and product links are reachable without clipping or page-level horizontal scrolling
    When the shopper narrows the list to the "Northline" brand and opens "Northline Pro 16"
    Then the illustration and product information are arranged <detail layout>
    And the description, specifications, return link, and "Add to cart" fit without clipping or page-level horizontal scrolling

    Examples:
      | viewport       | listing layout                              | detail layout |
      | desktop screen | filters beside a multi-column grid of cards | side by side  |
      | mobile screen  | filters above a single column of cards     | vertically    |
