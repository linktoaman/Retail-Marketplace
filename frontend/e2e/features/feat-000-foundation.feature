Feature: FEAT-000 React Storefront Foundation
  Preview the storefront without a separate application service and know what evidence
  is still needed before releasing it. The evidence examples are hypothetical, not results.

  @FEAT-000 @FAC-001
  Scenario Outline: The storefront opens in both previews and fits the screen
    Given the <preview> is available without a separate application service
    When a shopper opens the storefront entry on the <screen>
    Then the shopper sees the Laptop Store header, the Browse laptops heading, and the prototype notice
    And the header, main content, and footer fit without clipping or horizontal scrolling

    Examples:
      | preview                    | screen        |
      | npm development preview    | narrow screen |
      | npm development preview    | wide screen   |
      | served production artifact | narrow screen |
      | served production artifact | wide screen   |

  @FEAT-000 @FAC-002
  Scenario: The automated gates are satisfied only by complete release evidence
    Given the candidate builds successfully and passes lint and the bundled catalog contract
    And catalog filtering, cart rules, and checkout validation each reach at least 80 percent branch coverage
    And the automated mock checkout and saved-cart journeys both pass against the production artifact
    And the dependency scan completes with no unresolved high or critical findings
    And a software bill of materials is retained for that release candidate
    When the reviewer checks the automated release evidence
    Then the automated gates are satisfied, but the candidate still needs the other release checks

  @FEAT-000 @FAC-002
  Scenario Outline: Missing or failing evidence blocks release
    Given all other required release evidence is satisfactory
    But <evidence>
    When the reviewer checks the candidate for release
    Then the release is blocked

    Examples:
      | evidence                                                                  |
      | the production build fails                                                |
      | lint reports an error                                                     |
      | the bundled catalog fails its contract                                    |
      | checkout validation is below 80 percent despite adequate overall coverage |
      | the saved-cart journey was skipped                                        |
      | the mock checkout journey fails                                           |
      | the dependency scan was not run                                           |
      | the dependency scan has an unresolved high finding                        |
      | the dependency scan has an unresolved critical finding                    |
      | the candidate has no software bill of materials                           |

  @FEAT-000 @FAC-003
  Scenario Outline: The full shopping flow is verified on each required browser
    Given the reviewer has signed in to the protected demo on <browser>
    And the storefront cache is cold without signing the reviewer out
    When the reviewer opens the storefront and completes the full shopping flow
    Then the visible listing appears within 3 seconds of navigation, excluding sign-in time
    And no core controls are clipped and the page does not scroll horizontally
    And the reviewer recovers from no results and invalid checkout details
    And cart edits survive a refresh and reopening the same browser profile
    And the cart stays usable and warns the shopper if saved data is unreadable or storage is unavailable
    And saved cart entries for unavailable products are reconciled
    And removing the last item offers a way back to shopping
    And removing the last item and completing mock checkout are checked separately
    And cleared items do not return after refreshing or reopening in either case

    Examples:
      | browser                    |
      | desktop Chrome             |
      | Safari on a physical phone |

  @FEAT-000 @FAC-003
  Scenario: The hosted demo protects content and can restore the prior release
    Given the candidate is deployed to the company-managed protected HTTPS demo
    When the reviewer checks hosted access, privacy, and rollback
    Then signed-out users and users outside the approved group cannot access protected pages or assets
    And an authorized user can open and refresh a direct storefront link
    And an authorized request for a missing asset returns not found rather than the storefront
    And fictitious checkout details stay out of requests, URLs, logs, and browser storage
    And the cart snapshot stores only product identifiers and quantities
    And the storefront uses no client telemetry, external data or assets, remote fonts, or bundled credentials
    And checkout does not collect payments or place real orders
    And restoring the previous static artifact and matching access and routing configuration is rehearsed
    And the reviewer rechecks protected entry, out-of-group denial, authorized deep links, and saved-cart recovery

  @FEAT-000 @FAC-003
  Scenario: Technical checks do not count as stakeholder completion
    Given the automated, hosted, and real-device checks have passed
    But no stakeholder session has taken place
    When the reviewer checks the demo acceptance record
    Then unassisted stakeholder completion is pending

  @FEAT-000 @FAC-003
  Scenario: Stakeholder completion counts only when it is unassisted
    Given all participating stakeholders receive the same shopping task and fictitious details
    When each participant attempts the task once on desktop or mobile
    Then a separate record captures the participant reference, device, mock confirmation, and any help
    And a participant counts as complete only if they reach mock confirmation without help
    And the participation target is met only if every participating stakeholder completes unassisted
