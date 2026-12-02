Feature: FEAT-004 Mock Checkout
  Shoppers can try checkout with fictitious details without placing an order or making a payment.

  @FEAT-004 @FAC-001
  Scenario: Checkout shows the same items and totals as Cart
    Given Cart shows two Alder Air 13 laptops and one Meridian Studio 14
    When the shopper chooses Proceed to checkout
    Then the summary matches Cart: two Alder Air 13 laptops for $1,398.00 and one Meridian Studio 14 for $949.00
    And the item total is $2,347.00 USD with no tax or shipping added
    And checkout asks the shopper to use fictitious details only
    And the only fields are Name, Email, Street address, City, and Country, all required
    And there are no payment or postal code fields
    When the shopper chooses Back to cart
    Then Cart still shows the same items, quantities, and total

  @FEAT-004 @FAC-002
  Scenario: An empty cart cannot be submitted
    Given the shopper has an empty cart
    When the shopper opens checkout directly
    Then checkout explains that items must be added before checking out
    And there is no checkout submission control
    When the shopper chooses Browse laptops
    Then the laptop catalog opens

  @FEAT-004 @FAC-002
  Scenario: Submitting a blank form identifies each missing field
    Given the shopper opens checkout with two Alder Air 13 laptops and one Meridian Studio 14
    When the shopper leaves all five fields blank and chooses Complete mock checkout
    Then each field shows its own required-field message
    And the fields stay blank and the cart still contains the same items and total

  @FEAT-004 @FAC-002
  Scenario: The shopper can correct invalid details and retry
    Given the shopper opens checkout with two Alder Air 13 laptops and one Meridian Studio 14
    When the shopper leaves Name blank, enters an incorrectly formatted email, types only spaces in Street address, and fills City and Country with fictitious details
    And the shopper chooses Complete mock checkout
    Then Name and Street address each show a required-field message and Email shows a format message
    And all five fields retain their values, including the spaces, and the cart items and total are unchanged
    When the shopper corrects only Name, Email, and Street address with valid fictitious details and submits again
    Then checkout shows the mock confirmation

  @FEAT-004 @FAC-003
  Scenario: Completing mock checkout clears the saved cart
    Given browser storage is working and Cart has saved two Alder Air 13 laptops and one Meridian Studio 14
    When the shopper completes checkout with valid fictitious details
    Then the confirmation says no real order was placed and no payment was taken
    And the Cart badge shows zero items
    When the shopper chooses Return to shopping and opens Cart from the laptop catalog
    Then Cart is empty
    When the shopper refreshes Cart and later reopens it in the same browser profile
    Then Cart is empty after each visit and neither laptop returns

  @FEAT-004 @FAC-003
  Scenario: Refreshing confirmation does not show success again
    Given the shopper has just completed mock checkout with valid fictitious details
    When the shopper refreshes confirmation
    Then the page explains that confirmation is unavailable and does not show success
    And Browse laptops takes the shopper to the laptop catalog

  @FEAT-004 @FAC-003
  Scenario: A fresh confirmation link offers a way back to shopping
    Given the shopper is starting a fresh visit with an empty cart and has not completed checkout
    When the shopper opens the confirmation link directly
    Then the page explains that confirmation is unavailable and does not show success
    And Browse laptops takes the shopper to the laptop catalog

  @FEAT-004 @FAC-004
  Scenario: Checkout does not send or save the details the shopper types
    Given browser storage is working and the shopper opens checkout with a saved cart
    When the shopper enters fictitious details with an incorrectly formatted email
    Then no typed checkout value appears in any network request, browser address, or browser storage
    When the shopper tries to submit
    Then the email error appears without exposing any typed value in network requests, the browser address, or browser storage
    When the shopper corrects the email and submits successfully
    Then no original or corrected checkout value appears in any network request, browser address, or browser storage during correction or submission
    And the confirmation does not repeat the details

  @FEAT-004 @FAC-004
  Scenario: Leaving or refreshing checkout discards unsent details
    Given browser storage is working and the shopper opens checkout with a saved cart
    When the shopper enters fictitious details, goes back to Cart, and returns to checkout
    Then all five fields are blank and the cart items and total are unchanged
    When the shopper enters fictitious details again and refreshes checkout before submitting
    Then all five fields are blank again and the cart items and total are unchanged

  @FEAT-004 @FAC-005
  Scenario Outline: The shopper can correct and finish checkout on <layout>
    Given the shopper is using the <layout> layout and Cart shows two Alder Air 13 laptops and one Meridian Studio 14
    When the shopper proceeds to checkout and submits fictitious details with an incorrectly formatted email
    Then the email error is readable and the shopper can reach and use the form controls without clipping or horizontal page scrolling
    When the shopper corrects the email and submits again
    Then the mock confirmation is readable and Return to shopping is usable without clipping or horizontal page scrolling

    Examples:
      | layout  |
      | desktop |
      | mobile  |
