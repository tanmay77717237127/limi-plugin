# From competitor research to a creator brief

A scheduling app wants more trial signups from barbers. Its only confirmed feature is letting customers book a cancelled slot. These fictional inputs exercise both skills offline. No live search or campaign ran.

## What can a public ad tell you?

| Input | First shot | Next action | Missing |
| --- | --- | --- | --- |
| A | Empty appointment book | Start a free trial | Signups and spend |
| B | Phone alert | Book a demo | Signups and spend |

Two ads change both the opening and the offer. Even if you knew which had more signups, you couldn't isolate the effect of the first shot. Test one change in your own ad.

Ask `meta-ad-research` for JSON using the [README prompt](../README.md#how-do-i-turn-competitor-ads-into-a-brief). An example response:

```json
{
  "sources": ["A", "B"],
  "unknowns": ["competitor signups", "competitor spend"],
  "question": "Do barbers respond better to seeing the empty chair or the customer booking it?",
  "openings": ["A barber turns an empty chair toward the door.", "A customer taps Book on a newly available slot."],
  "shared_cut": "Show the same real booking confirmation, then invite the viewer to try the app.",
  "metric": "Completed trial signups divided by landing page visits for each version"
}
```

## Who could show the feature?

Copy this into `creator-shortlist`:

> Use only these fictional Instagram notes. Spend $0. We need a creator based in India who teaches barbers how to manage bookings. P1: @example_a, Pune, shows barbers how to reopen a cancelled slot in their shop. P2: @example_b, Mumbai, shows a fade haircut. P3: @example_a, Pune, explains the booking calendar. Which creator should we brief? What if the audience must be based in India?

**Expected decision:** Shortlist @example_a once, citing P1 and P3. P2 supports haircut technique; booking expertise is unknown. If Indian audience location is required, neither qualifies yet. Ask for an aggregate audience breakdown before committing.

**Brief:** Show a cancellation, reopen the slot and finish on a booking confirmation. Record a demo account with fictional details. Keep the actual interface visible so a viewer can repeat the steps.

## Where does Limi fit?

For the empty-chair opening, take a photo you own and [add it to Limi](https://trylimi.com/features/photo-to-video). Try: “The barber gently turns the empty chair toward the door. The camera holds still.” Check the price before making the clip. Use a real screen recording for the booking steps.

For live research, check [treg's public ad searches](https://treg.to/catalog/meta-ads) and [creator search options](https://treg.to/catalog/creators/search) against the tools available in your [Limi connection](https://trylimi.com/mcp). Availability and costs vary.
