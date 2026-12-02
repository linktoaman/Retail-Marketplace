Feature: FEAT-002 Store Navigation
  Shoppers can move between store pages without losing their cart.
  Hosted scenarios require the company-managed protected demo and approved access setup.
  Integrated scenarios require cart restoration and guarded mock checkout to be available.

  @FEAT-002 @FAC-001 @integrated
  Scenario Outline: Store links keep the cart intact on the return from Checkout
    Given a shopper on a <screen> screen has two Alder Air 13 laptops and one Meridian Studio 14 in their cart
    And the shopper is on the laptop listing
    When the shopper follows the listing link for Alder Air 13
    Then the Alder Air 13 details are shown
    When the shopper follows the Cart link
    Then Cart shows the two Alder Air 13 laptops and one Meridian Studio 14
    When the shopper follows the Checkout link
    Then Checkout is shown with the same items and quantities
    When the shopper follows the link back to Cart without submitting checkout
    Then Cart still shows the same items and quantities

    Examples:
      | screen  |
      | desktop |
      | mobile  |

  @FEAT-002 @FAC-002
  Scenario Outline: Direct store links show the intended page on arrival and refresh
    Given the shopper can access the store and has an empty cart
    When the shopper opens the <link> directly
    Then the store shows <view>
    When the shopper refreshes the page
    Then the store still shows <view>

    Examples:
      | link              | view                 |
      | listing link      | the laptop listing   |
      | Alder Air 13 link | Alder Air 13 details |
      | Cart link         | the empty Cart       |

  @FEAT-002 @FAC-002 @integrated
  Scenario: An authorized shopper with a saved cart can open and refresh Checkout
    Given the shopper can access the store and has two Alder Air 13 laptops and one Meridian Studio 14 saved in the cart
    When the shopper opens the Checkout link directly
    Then the checkout form and summary show a checkout ready for those items and quantities
    When the shopper refreshes the page without submitting
    Then Checkout is still available with the same items and quantities

  @FEAT-002 @FAC-002
  Scenario: An empty cart cannot proceed to Checkout
    Given the shopper can access the store and is viewing an empty Cart
    Then Cart offers no enabled way to proceed to Checkout
    When the shopper opens the Checkout link directly
    Then the store explains why checkout cannot proceed and offers a way back to Cart
    And no checkout can be submitted
    When the shopper refreshes the page
    Then checkout is still blocked and the way back to Cart remains available

  @FEAT-002 @FAC-002
  Scenario: A fresh confirmation link cannot imply success
    Given the shopper can access the store in a fresh session with no completed mock checkout
    When the shopper opens the confirmation link directly
    Then the store shows that confirmation is unavailable and offers a way back to the laptop listing
    And the store does not say that an order was placed or a payment was taken
    When the shopper refreshes the page
    Then confirmation is still unavailable and the way back to the laptop listing remains available

  @FEAT-002 @FAC-002 @integrated
  Scenario: Completing mock checkout makes a simulated confirmation available
    Given the shopper can access the store and has items in the cart
    When the shopper submits mock checkout with valid fictitious details
    Then the store shows a mock confirmation stating that no real order was placed and no payment was taken
    And the confirmation offers a way back to the laptop listing

  @FEAT-002 @FAC-002
  Scenario Outline: Unknown links offer a return to shopping
    Given the shopper can access the store
    When the shopper opens <link> directly
    Then the store shows <message> and offers a link to browse laptops
    When the shopper refreshes the page
    Then the same recovery page is shown
    When the shopper follows the browse link
    Then the laptop listing is shown

    Examples:
      | link                          | message                         |
      | an unknown store page link    | that the page was not found     |
      | an unavailable laptop link    | that the product was not found  |

  @FEAT-002 @FAC-003 @hosted
  Scenario Outline: Protected content is withheld without approved access
    Given the protected HTTPS demo is available and an approved shopper has already loaded the requested content
    And the requester uses a separate <profile> browser profile
    When the requester asks directly for <content> without completing a new sign-in
    Then the host responds with <result>
    And the host returns neither the storefront entry nor the requested asset bytes

    Examples:
      | profile      | content                     | result               |
      | signed-out   | the storefront home         | a sign-in challenge  |
      | signed-out   | the storefront entry file   | a sign-in challenge  |
      | signed-out   | the Alder Air 13 deep link  | a sign-in challenge  |
      | signed-out   | the deployed script         | a sign-in challenge  |
      | out-of-group | the storefront home         | an access denial     |
      | out-of-group | the storefront entry file   | an access denial     |
      | out-of-group | the Alder Air 13 deep link  | an access denial     |
      | out-of-group | the deployed script         | an access denial     |

  @FEAT-002 @FAC-003 @hosted
  Scenario: Approved access serves the deployed entry, deep link, and script
    Given the shopper is signed in and belongs to the approved group on the protected HTTPS demo
    When the shopper opens the storefront home and then requests the storefront entry file directly
    Then both requests return the deployed storefront entry
    When the shopper opens the Alder Air 13 deep link directly and refreshes it
    Then the address stays on that product and the Alder Air 13 details render both times
    When the shopper requests the deployed script directly
    Then the host returns that script with a script content type rather than the storefront entry

  @FEAT-002 @FAC-003 @hosted
  Scenario: A missing asset does not fall back to the storefront entry
    Given the shopper is signed in and belongs to the approved group on the protected HTTPS demo
    And the requested script is absent from the deployed build
    When the shopper requests that script directly
    Then the host returns a not-found response rather than the storefront entry

  @FEAT-002 @FAC-003 @hosted @integrated
  Scenario: Rolling back the paired release preserves access and restores compatible cart items
    Given the protected HTTPS demo has a candidate build and a previous build with its matching routing and access rules
    And an approved shopper saved two Alder Air 13 laptops and one Meridian Studio 14 on the candidate build
    And the previous build has a different price for Alder Air 13 and does not include Meridian Studio 14
    When the operator restores the previous build and its matching rules on the same protected host
    Then the deployed entry and script come from the restored build
    And signed-out requests to the home, product deep link, and restored script require sign-in without returning protected content
    And out-of-group requests to the same content are denied without returning protected content
    And the approved shopper can open and refresh the Alder Air 13 deep link
    And an absent script still returns not found rather than the storefront entry
    When the shopper reopens the store in the same authorized browser profile without resetting its saved cart
    Then Cart contains two Alder Air 13 laptops at the restored catalog price
    And Meridian Studio 14 is removed and the total reflects only the retained laptops
