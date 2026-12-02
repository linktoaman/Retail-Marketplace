Feature: FEAT-003 Shopping Cart
  Shoppers can edit their cart, return to it in the same browser, and keep shopping
  if the browser cannot save their changes. The checkout scenario requires FEAT-004.

  @FEAT-003 @FAC-001
  Scenario: Adding the same laptop twice updates one line and counts both units
    Given browser storage is working and the shopper has an empty cart
    When the shopper adds Alder Air 13 twice and opens Cart
    Then Cart shows one Alder Air 13 line with quantity 2 at $699.00 each
    And the Cart badge counts 2 units
    And the line subtotal and cart total are both $1,398.00

  @FEAT-003 @FAC-001
  Scenario: Quantity changes preserve whole units and recalculate the total
    Given Cart shows two Alder Air 13 laptops and one Meridian Studio 14
    When the shopper increases the Alder Air 13 quantity to 3
    Then the Alder Air 13 subtotal is $2,097.00 and the Meridian Studio 14 subtotal is $949.00
    And the Cart badge counts 4 units and the cart total is $3,046.00
    When the shopper decreases the Alder Air 13 quantity twice
    Then the Alder Air 13 subtotal is $699.00 and the cart total is $1,648.00
    And the Cart badge counts 2 units
    And both lines show quantity 1 and cannot be decreased below 1

  @FEAT-003 @FAC-001 @FAC-002
  Scenario: Canceling removal keeps the line, but confirming the last removal clears the saved cart
    Given browser storage is working and Cart shows two Alder Air 13 laptops and one Meridian Studio 14
    When the shopper asks to remove Alder Air 13 and cancels
    Then both lines and quantities are unchanged, the badge counts 3 units, and the total is $2,347.00
    When the shopper asks again to remove Alder Air 13 and confirms
    Then only one Meridian Studio 14 remains, the badge counts 1 unit, and the total is $949.00
    When the shopper confirms removal of Meridian Studio 14
    Then Cart is empty and the badge counts 0 units
    And the saved cart is cleared
    When the shopper refreshes and then reopens the store after restarting the same browser profile
    Then Cart is empty after each visit and neither removed line returns

  @FEAT-003 @FAC-002
  Scenario: Refresh and browser restart restore the last quantity edit
    Given browser storage is working and Cart shows one Alder Air 13 and one Meridian Studio 14
    When the shopper increases the Alder Air 13 quantity to 2 and refreshes Cart
    Then Cart shows two Alder Air 13 laptops and one Meridian Studio 14 with a total of $2,347.00
    When the shopper closes the browser and reopens Cart in the same profile at the same storefront
    Then Cart still shows two Alder Air 13 laptops and one Meridian Studio 14
    And the Cart badge counts 3 units and the cart total is $2,347.00

  @FEAT-003 @FAC-002
  Scenario: A saved cart uses current catalog prices
    Given the shopper saved two Alder Air 13 laptops and one Meridian Studio 14 when Alder Air 13 cost $649.00
    And Alder Air 13 now costs $699.00 and Meridian Studio 14 still costs $949.00
    When the shopper reopens Cart in the same browser profile at the same storefront
    Then Cart restores both lines with their saved quantities
    And the Alder Air 13 subtotal is $1,398.00 and the Meridian Studio 14 subtotal is $949.00
    And the cart total is $2,347.00 instead of $2,247.00

  @FEAT-003 @FAC-002 @integrated
  Scenario: Successful mock checkout clears the saved cart
    Given mock checkout is available and browser storage is working
    And Cart shows two Alder Air 13 laptops and one Meridian Studio 14 saved for later
    When the shopper completes mock checkout with valid fictitious details
    Then the store shows a simulated confirmation and the Cart badge counts 0 units
    And the saved cart is cleared
    When the shopper returns to Cart, refreshes, and later reopens it in the same browser profile
    Then Cart is empty on every visit and neither checked-out line returns

  @FEAT-003 @FAC-003
  Scenario Outline: An invalid saved cart is discarded when storage allows it
    Given the saved cart contains <problem> and browser storage can clear it
    When the shopper opens Cart
    Then Cart is empty, the badge counts 0 units, and a notice says the saved cart could not be read
    And the invalid saved cart is discarded
    When the shopper refreshes Cart
    Then Cart remains empty and the notice does not reappear

    Examples:
      | problem                       |
      | unreadable text               |
      | a laptop with a zero quantity |

  @FEAT-003 @FAC-003
  Scenario: Restore keeps available laptops and rewrites the saved cart
    Given the saved cart contains two Alder Air 13 laptops and three laptops no longer sold
    When the shopper opens Cart
    Then Cart shows only Alder Air 13 with quantity 2 and a total of $1,398.00
    And the Cart badge counts 2 units and a notice says unavailable products were removed
    And the saved cart now contains only the two Alder Air 13 laptops
    When the shopper refreshes Cart
    Then the same two units are restored and the notice does not reappear

  @FEAT-003 @FAC-003
  Scenario: A storage read failure does not prevent new cart edits
    Given the browser can save changes but cannot read a saved cart containing Meridian Studio 14
    When the shopper opens Cart
    Then Cart starts empty and warns that an older saved cart may return
    When the shopper adds Alder Air 13, increases its quantity to 2, and returns to the listing and back
    Then Cart shows only two Alder Air 13 laptops with a total of $1,398.00

  @FEAT-003 @FAC-003
  Scenario: A storage write failure leaves the edited quantity available in the current visit
    Given Cart restores two Alder Air 13 laptops and browser storage rejects updates to the saved cart
    When the shopper increases the quantity to 3 and returns to the listing and back
    Then Cart shows 3 units with a total of $2,097.00
    And Cart warns that the edit was not saved and the older saved cart still contains 2 units

  @FEAT-003 @FAC-003
  Scenario: A storage clear failure leaves the current cart empty and warns of stale saved items
    Given Cart restores two Alder Air 13 laptops and browser storage refuses to discard the saved cart
    When the shopper confirms removal of the Alder Air 13 line
    Then Cart is empty and the badge counts 0 units
    And Cart warns that the older saved cart may return
    When the shopper returns to the listing and back without refreshing
    Then Cart is still empty even though the saved cart still contains 2 units

  @FEAT-003 @FAC-004
  Scenario Outline: Populated Cart controls and totals fit on desktop and mobile
    Given a shopper on a <screen> screen has two Alder Air 13 laptops and one Meridian Studio 14 in Cart
    When the shopper opens Cart
    Then both rows, their quantity and removal controls, the $2,347.00 total, and the checkout link are reachable
    And the page does not scroll horizontally
    When the shopper confirms removal of Alder Air 13
    Then the Meridian Studio 14 row and its removal control remain usable
    And the total is $949.00 and the checkout link remains reachable without horizontal scrolling

    Examples:
      | screen  |
      | desktop |
      | mobile  |

  @FEAT-003 @FAC-004
  Scenario Outline: Empty Cart offers a return to shopping on desktop and mobile
    Given a shopper on a <screen> screen has an empty cart
    When the shopper opens Cart
    Then Cart shows the empty message and offers Browse laptops but no checkout link
    And the page does not scroll horizontally
    When the shopper follows Browse laptops
    Then the laptop listing is shown

    Examples:
      | screen  |
      | desktop |
      | mobile  |
