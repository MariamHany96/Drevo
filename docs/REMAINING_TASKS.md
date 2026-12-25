# Remaining tasks

## Only you can do or decide these

| # | Question or task | What the app does now |
| --- | --- | --- |
| 1 | Is an old version online, with real users or payments? | Assumed no |
| 2 | Replace the old Google / Firebase key ([how](DEPLOYMENT_GUIDE.md)) | The new code contains no key |
| 3 | Open Paymob (or other) and SMS business accounts | Test payments; codes on screen locally |
| 4 | Final app identity: `app.drivemate.egypt` or another? It cannot change after the first store upload | `app.drivemate.egypt` |
| 5 | A student who does not come: is the lesson lost and the coach paid? | Yes |
| 6 | Late cancellation, 2 to 6 hours before: half back, half to the coach? | Yes |
| 7 | More than one lesson a day? | No |
| 8 | Is 15% the right commission? | 15% |
| 9 | When and how do centres get paid, and who sets the price added to theirs? | Finance page shows what is owed; paid outside the app; student sees one total price |
| 10 | Who answers problem reports and SOS messages, and at what hours? | SOS is saved for administrators and shows 122 and 123. It must not be sold as a rescue service |
| 11 | Privacy policy, terms, refund rules, support phone | Links are hidden until you set them |
| 12 | Lawyer: data law 151 of 2020, holding customers' money, coach licences and insurance | – |

## Development, in order

| Task | Size |
| --- | --- |
| Test and fix the mobile app on phones | Large |
| Payment and SMS tests with provider accounts | Medium |
| File storage for photos and coach documents | Medium |
| Notification taps that open the right screen | Small |
| Alerts and daily backups on the host | Small |
| Names for icon-only buttons; screen-reader test | Medium |
| Load test and independent security test | Medium |
| Pages for coach and centre lists | Small |
| Split the very large screens; long lists on mobile | Large |
| Share live updates between servers | Small |
| Promo codes, live location, statistics | Later |

## Checklist of the roadmap

| Task | Status |
| --- | --- |
| 1.1 Take old copies offline | Needs your input |
| 1.2 Remove dangerous routes | Tested |
| 1.3 Remove card form and pretend success | Tested |
| 1.4 Remove invented claims | Implemented |
| 1.5 Lock files, type errors, one name | Tested; app identity needs your input |
| 1.6 Automatic checks | Implemented; runs after your first push to GitHub |
| 1.7 Hide unfinished features | Implemented |
| 2.1 PostgreSQL | Tested |
| 2.2 Sessions, roles, ownership | Tested |
| 2.3 Split the server | Implemented |
| 2.4 Validation, errors, limits, logs | Tested |
| 2.5 Shared code | Implemented as a checked copy, not a package |
| 2.6 Load only your own data | Tested |
| 2.7 Split large screens, Expo Router | Not started |
| 3.1 Phone sign-in | Tested, without real SMS |
| 3.2 Administrator accounts, audit log | Tested |
| 3.3 Coach documents | Partial: numbers and human review; no private document upload |
| 3.4 Availability, holds, statuses | Tested |
| 3.5 Paymob | Tested with made-up messages; needs your account |
| 3.6 Ledger, commission, payouts | Tested |
| 3.7 Push, reminders, retry | Implemented; needs your accounts |
| 3.8 Deletion, reports, legal pages | Partial: blocking another user and the texts are missing |
| 3.9 Later features | Not started |
| 4.1 Automate critical cases | Tested |
| 4.2 to 4.5 Devices, accessibility, load, security review | Not started |
| 5.1 to 5.5 Hosting, secrets, backups, alerts, legal | Needs your input; files and guides are ready |
| 6.1 to 6.5 Pilot, stores, growth | Not started |
