# Drevo frontend refactor

Read this file at the start of every session. It holds the decisions, what is done and what is left.

**Status, 26 December 2026:** the audit, the approved security fixes and most of Phase 1 are done, on `refactor/frontend`. The component proposal, [REFACTOR-components.md](REFACTOR-components.md), waits for approval. Nothing is moved to shared components yet.

Full counted tables: [REFACTOR-inventory.md](REFACTOR-inventory.md).

## 1. Stack and structure

| | Web (`src/`) | Mobile (`apps/mobile/`) |
| --- | --- | --- |
| Framework | React 19.3.1, Vite 8.4.5 | Expo 58.1.5, React Native 0.88.2 |
| Styling | Tailwind 4 classes with hard-coded values | `StyleSheet` with a partial theme, `drevoTheme.ts` |
| Icons | `lucide-react` 0.546 | `lucide-react-native` 1.96 |
| Navigation | Own context and URL checks, no router | Own context, no router |
| Fonts | Inter, Cairo for Arabic, JetBrains Mono | The phone's system font. No brand font is loaded |
| UI files | 85 | 66 |
| Lines in UI files | 54,349 | 59,858 |

**This differs from the brief.** The web app is ordinary React with Tailwind, not React Native Web. A component cannot be one file for both. The plan becomes: one props API and one set of token values, with a separate web and mobile implementation.

**How code is shared.** `src/core` holds the API client, rules, types and data. `npm run core:sync` copies the `api`, `booking`, `client`, `validation`, `types`, `utils` and `data` folders to `apps/mobile/src/core`. Only `.ts` files at the top of those folders are copied. By my text comparison the copies match, except `apiBase.ts`, which is meant to differ. The script is in `server/`, so I will not edit it. New shared code goes in the folders it already copies.

**Good news for the global loader.** Each app has exactly one `fetch`, inside `apiFetch` in `core/api/apiBase.ts`. No new wrapper is needed.

## 2. Baseline

Measured on 26 December 2026 on Windows with a portable Node 22.24.0 and the locked packages (`npm ci`). Compare every later step with this table.

| Check | Command | Result |
| --- | --- | --- |
| Shared code in step | `npm run core:check` | Same in both apps |
| Types, web and server | `npm run typecheck` | 0 errors |
| Types, mobile | `npm run typecheck` in `apps/mobile` | 0 errors |
| Lint, server, web and tests | `npm run lint` | 0 problems |
| Tests | `npx vitest run`, one file at a time | 78 of 78 (access 11, auth 13, booking 28, migrations 7, payments 19) |
| Smoke test | `npm run smoke` | Passed |
| Web build | `npm run build` | Passed. Main file 681 KB, 200 KB compressed. `StudentLearnHome` 522 KB, 137 KB compressed |
| Android bundle | `npx expo export --platform android` | Passed, 6.3 MB |
| `npm audit`, web and server | | 0 |
| `npm audit`, mobile | | 8: 2 high, 6 moderate |

Not run: tests on a real PostgreSQL, the iOS build, and the app on a phone.

What these checks cannot catch:

- All 78 tests are server tests. **There are no frontend tests**, so nothing automatic notices a changed screen.
- Mobile has no lint setup.
- The web `tsconfig.json` does not turn on `strict`. The server and mobile configs do.
- The project's own notes say the mobile app was never run on a phone or emulator.
- The zip had no git history. The history of this repository starts on 26 December 2026.

## 3. What the UI is made of

| | Web | Mobile |
| --- | --- | --- |
| Raw buttons | 679 | 477 (471 `TouchableOpacity`, 6 `Pressable`) |
| Shared button | 53 | 97 |
| Raw text inputs, selects, textareas | 191 | 35 |
| Shared inputs | 11 | 53 |
| Hand-made or raw dialogs | 43 full-screen overlays, `Modal` included | 20 `Modal`, `DrevoModal` included |
| Shared dialog | 17 | 35 |
| Distinct button styles | 406 | 262 |
| Distinct font sizes | 27 | 31 |
| Text size, weight and line height combinations | 159 | 141 |
| Icons drawn | 1,007 | 680 |
| Strings containing Arabic | 3,977 | 2,467 |
| Hex colours typed in, illustrations included | 8,532 | 1,321 |

Also:

- 188 distinct hex colours across both apps, including the lesson illustrations.
- 134 icon names are imported on web and 114 on mobile. All come from Lucide. There are no icon image files to move.
- Inline SVG is mostly illustrations: engine scenes, road signs, progress rings, charts. **I recommend leaving illustrations alone** and only moving true icons to `Icon`.
- 29 image files are byte-for-byte copies in both apps.
- Accessibility labels: 134 on web, only 24 in the whole mobile app.
- RTL on web already uses logical classes: 331 logical against about 36 physical matches. Mobile flips by hand with `isRtl`, `rtlRow` and `rtlText`, and switches language at once without a reload.

### Text: proposed variants

Real use of each size:

| Size | Web | Mobile | Proposed name |
| --- | --- | --- | --- |
| 9, 9.5 | 9 | 9 | keep as is, list later |
| 10, 10.5 | 278 | 142 | `micro` (extra) |
| 11, 11.5 | 551 | 314 | `caption` |
| 12, 12.5 | 957 | 388 | `body`, the default |
| 13, 13.5 | 166 | 154 | `label` |
| 14 | 295 | 116 | `bodyLarge` |
| 15, 15.5 | 113 | 73 | `bodyXLarge` (extra) |
| 16, 16.5 | 124 | 47 | `subtitle` |
| 17, 18 | 65 | 28 | `titleSmall` (extra) |
| 20, 22 | 52 | 24 | `title` |
| 24, 28, 30 | 53 | 13 | `heading` |

A few one-off sizes (8, 19, 21, 25 to 27, 31, 32 and above) are only in the inventory file.

Rows with two or three sizes hold values that are **different today**. Joining them is a visible change and needs your yes. Until then each keeps its own token.

Weights in use: 400, 500, 600, 700, 800, 900. The main text colours are `#0A1230`, `#5F6582`, `#0044FC`, `#3D4466`, white, `#0B8A4E` and `#B42318`. They cover most uses.

### Buttons: proposed variants

Most common heights are 52, 48, 44, 42, 40, 38, 36 and 34. The most common radius is 14, then 12 and 10.

| Variant | Looks like | Exists today as |
| --- | --- | --- |
| `primary` | `#0044FC` fill, white text | `primary` |
| `secondary` | web: `#F0F2F7` fill, dark text. **Mobile: `#EBF0FF` fill, blue text** | `secondary`, different on each app |
| `outline` | white with `#E4E7EF` border | `outline` |
| `text` | transparent | `ghost` |
| `danger` | `#B42318` fill | `danger` |
| `success` (extra) | `#0B8A4E` fill | `emerald` on both |
| `dark` (extra) | `#0A1230` fill | `dark`, web only |

| Size | Web today | Mobile today |
| --- | --- | --- |
| xs (extra) | 38 | 34 |
| small | 42 | 40 |
| medium | 48 | 46 |
| large | 52 | 54 |

The shared buttons already disagree between the apps. Matching them would be visible, so I will keep each app's values unless you say otherwise.

### Screens holding business logic

31 of 85 web UI files and 19 of 66 mobile UI files use the API service directly, counting the two app contexts. The heaviest:

| File | Lines | API calls | `useState` |
| --- | --- | --- | --- |
| `StudentLearnHomeScreen.tsx` (mobile) | 6,598 | 9 | 59 |
| `StudentLearnHome.tsx` (web) | 4,307 | 9 | 54 |
| `CenterWebPortal.tsx` (web) | 3,662 | 25 | 43 |
| `CentersManagementView.tsx` (web) | 2,976 | 12 | 40 |
| `InstructorDashboard.tsx` (web) | 2,952 | 16 | 37 |
| `InstructorDashboardScreen.tsx` (mobile) | 2,703 | 15 | 36 |
| `CenterPortalScreen.tsx` (mobile) | 2,291 | 13 | 55 |
| `AppContext.tsx` (web) | 1,555 | 33 | 49 |
| `MobileAppContext.tsx` (mobile) | 1,467 | 33 | 49 |

`TheoryDashboard.tsx` and `PhoneOtpVerification.tsx` on web are imported by nothing. They are candidates for Phase 4.

## 4. Security findings

This covers the frontend by reading the code. Client checks never replace server checks, and this is not a claim that the app is secure. I found no critical issue.

| # | Severity | Where | Risk | Proposed fix | Changes behaviour? |
| --- | --- | --- | --- | --- | --- |
| S1 | **High** | Mobile `CenterPortalScreen.tsx:611`, `:685`, `:1498` | Centre passwords are shown in plain text while typing: sign-in, registration and new team member. The keyboard may also learn them. Web masks its fields | Mask them, turn off autocorrect and capitals. A show/hide button would match web | **Yes, visible** |
| S2 | Medium | Web `core/api/apiBase.ts` | The session token of students and coaches is in `localStorage` for up to 30 days, so any script injection could steal it | Needs a secure `HttpOnly` cookie from the server. Staff tokens already use `sessionStorage` | Backend work, may sign people out |
| S3 | Medium | Both app contexts, `refreshAccount` | If someone signs out while data is loading, late answers can put the old account's data back in memory. Found by reading, not reproduced | Ignore answers that belong to an ended session | No, apart from the fix |
| S4 | Medium | Both app contexts, `clearAccountData` | Sign-out leaves some things behind: the payment window and its pending package, graduation state, and coach fields such as location, licence expiry and time slots | Reset them too | No, apart from the fix |
| S5 | Medium | Both apps, `drivemate_face_id_phone` | The phone number stays in plain storage after sign-out. Gender, booking preferences and theory progress stay too, and are shown to the next person | Store a plain yes/no instead of the number. Clear the rest on sign-out | **Yes**: app lock setting and progress |
| S6 | Medium | Mobile `openExternalUrl`, and `InstructorMediaProfileModal.tsx:391` | A coach's video link that is not YouTube is opened as is, so it could start another app through a custom address type | Allow only `https`, `http` and `tel` | Only for unsafe links |
| S7 | Low | Web `VideoWebView.tsx`, `ReelsFeedModal.tsx`, `PaymentGatewayModal.tsx` | Links and the payment frame use addresses from the server without checking them. React 19 blocks `javascript:` links and the server's CSP limits frames | Allow `https` only; limit the payment frame to the Paymob host | Only for unsafe links |
| S8 | Low | Mobile `apiBase.ts` | A build could be made with an `http://` server address. Phones normally block it, but the app does not warn | Refuse `http://` in release builds | Only for a wrong build |
| S9 | Low | Web `platform/nativeBridge.ts:184` | A biometric check that reports success without checking anyone. **Nothing calls it today**, but it is dangerous to leave | Delete it | No |
| S10 | Low | `apiService.ts:45` in both apps | An error message shows the full server address to users | Shorter message | Yes, wording |
| S11 | Low | `useStudentLocation` in both apps | Asks for location when a screen opens, not when the person chooses to. The app has a reason to use location, so this is about privacy | Ask on tap | **Yes** |
| S12 | Low | `apiService.getInstructors` | The student's gender goes in the address, which proxies may log | Needs a server change | Backend work |
| S13 | Low | Mobile `app.json` | Android backup is not turned off, so plain app storage can be copied to a backup | `allowBackup: false` | Only after a reinstall |
| S14 | Low | Screens with `console.error(..., err)` | Error objects are written to the console in production | Log a short message only | No |
| S15 | Low here, rated high by npm | Mobile packages `domutils` and `css-select`, through `react-native-svg` | Slow or crashing CSS parsing on hostile SVG text. See the note below | No fix is available yet. Check again before release | No |
| S16 | Low | Web build | The hidden sales demo's code, speaker notes included, is still in the public build as its own file | Leave it out when the preview setting is off | No |

**About S15 and the other mobile advisories.** The affected SVG code is a separate CSS part of `react-native-svg`. The app does not import it. The `minimatch` advisory is in Expo's build tools, not in the app. **Do not run `npm audit fix --force`**: it would move Expo from 58 back to 52.

### Checked, with nothing found

- No keys matching common secret formats in the zip, and no `.env`, key or certificate file.
- Mobile keeps the token in Keychain or Keystore, for this device only.
- The app never collects card numbers. Paymob's own page does.
- Web and server packages: no known vulnerabilities.
- No WebView, `eval` or `dangerouslySetInnerHTML`. The one `innerHTML` is in a demo file that holds fixed text.
- One-time codes appear on screen only when the server is not deployed and no SMS provider is set.
- Live notifications use a one-use ticket, not the token.
- The service worker does not cache API answers.
- The built web and Android files contain no source maps.
- Mobile permissions all match a feature in use.
- No deep link handling exists yet, so there is nothing to validate.

### Not checked

- **Git history**, because the zip has none.

### For you to rotate

The project's notes (`docs/REMAINING_TASKS.md`, item 2) say an **old Google / Firebase key** is in the old repository's history and still has to be replaced. I have not seen it. Please confirm it was revoked. Also restrict the Google Maps keys to your domain and app.

### Needs the backend

These were in the original code. They were confirmed by reading it, not by running an attack. B1 and B2 were then reproduced with tests and fixed.

- **Fixed. B1, High: student phone numbers visible to unapproved coaches.** `GET /api/drivers/:driverId/open-requests` in `server/modules/requests.ts:925` checks that a coach asks about themselves, but not that they are active and verified. A pending or suspended coach gets the names and phone numbers of students with open requests in their area. The `respond` route next to it does check this. Fix: use the same check, and hide the phone, student id and full name until a coach is chosen.
- **Fixed. B2, Medium: suspended accounts stay signed in.** `resolveActor` in `server/http/session.ts:51` blocks deleted accounts only, although its comment says suspended ones lose access at once. It also does not check whether a centre is suspended. Some routes check the status themselves. Fix: block suspended coaches and centres, and end their sessions when they are suspended. Decide first whether a rejected or pending coach still needs access to send documents again.
- **B3, Medium, open: a live notification stream outlives an ordinary sign-out.** The server closes it when a coach or centre is suspended, but not when a session is signed out from elsewhere or expires. The web app closes its own stream at sign-out. Fix: tie each stream to its session.
- **B4, Low, open: old notifications keep full student names.** New ones to coaches use the first name only. Rows saved before the fix are unchanged. This matters only if a database with real people already exists.
- S2 and S12.
- The CSP is set in `server/app.ts`, only when deployed. It allows connections to any `https` address, which makes a stolen token easier to send out. Name the needed hosts instead.
- I saw no check of `videoUrl` in the coach video code of `server/modules/centers.ts`. I read only part of that file.
- Sign-out while offline removes the token from the device, but it stays valid on the server until it expires.

## 5. Bugs found, not fixed

Numbers 2 and 5 were later fixed as part of S4 and S1.

1. Mobile `updatePlatformSettings` reports success and shows a success message even when the server refuses. Web checks first. Nothing on mobile seems to call it at the moment.
2. Graduation state is not reset on sign-out (see S4).
3. A rescue request without a phone number uses the invented `+20 100 000 0000`. This is in the hidden preview features.
4. An error message tells people to change a "Backend Server URL" setting. I found no such setting.
5. In mobile `CenterPortalScreen`, `showPassword` is declared but the password field does not use it.

## 6. Where the brief conflicts with itself

| Topic | Conflict | My suggestion |
| --- | --- | --- |
| Seven text sizes | The apps use 27 and 31 sizes. Seven would visibly change text everywhere | Keep exact values as tokens. Join sizes later, one approved list at a time |
| Scaling by screen size | Any scaling changes the design on almost every phone | Build it, but keep the factor at 1 on phones |
| Tablets and iPad | `supportsTablet` is false, so iPads run the phone version. Supporting them is a visible change and a store setting | Leave off for now |
| Font follows language | Mobile uses the system font. Loading Inter and Cairo changes every screen and adds a package | Keep the system font on mobile |
| Native RTL with reload | Mobile already flips by hand, at once. Turning on native RTL too would flip things twice | Keep the current way inside shared components, so no reload is needed |
| Global loader | The student data reloads every 60 seconds, chat every 3 seconds and payment status every 4. A blocking loader would keep freezing the screen | Show it only for actions a person starts. Skip background loading, polling, and buttons with their own spinner |
| Existing loaders | 20 spinner uses on web, 20 `ActivityIndicator` on mobile, most of them inside buttons | Keep button spinners. Decide on the few full-area ones per feature |

Components I would skip, because the apps do not use them or barely do: `TimePicker` and `DatePicker` beyond the browser's own inputs, and `RadioButton` (one use). To be confirmed when I propose the props.

## 7. Decisions needed

1. C1 to C6 in [REFACTOR-components.md](REFACTOR-components.md).
2. Still open from the audit: S5, S8, S10, S11 and S13. Each changes something small. I suggest yes for S8 and S13.
3. B3 and B4 in section 4. They are backend changes outside the approved exception.

## 8. Plan after approval

1. Security fixes, high first, one commit each.
2. Phase 1: loading store in `src/core/client` so it syncs to mobile, path aliases, tokens with today's exact values, translation helper, `Icon`.
3. Phase 2: props and variants for each shared component, sent to you before building.
4. Phase 3 pilot: **onboarding and sign-in**. It exists on both apps, uses inputs, buttons, codes and errors, and is small enough to review. Then stop for your review.
5. Remaining features, in order: account and profile, notifications, chat, payments, learn, coach, centre, admin, life, demo.
6. Phase 4 cleanup.

## 9. Approved decisions

All on 26 December 2026:

- Use a portable Node 22 for the checks. It is in a temporary folder and may have to be downloaded again.
- Work in this local repository. `main` holds the untouched original. Nothing is pushed.
- Hide the centre passwords on mobile, with a show button.
- Fix S3, S4, S6, S7, S9, S14 and S16.
- Keep today's exact sizes, fonts and spacing. Join values only with approval.
- The global loader shows only for actions a person starts.
- Add a screenshot comparison tool, for development only. The package is named in C6 and is not installed yet.
- Exception to "do not edit the backend": B1 and B2 only.

## 10. Completed work

**Security**

| Item | What changed |
| --- | --- |
| B1 | Only approved independent coaches see open requests. They get the student's first name and no phone or id, in the list, the answer and the notification |
| B2 | Suspended coaches and centres lose access at once: sessions, live streams, stream tickets and, for coaches, push. A new sign-in is refused with a message. Pending and rejected accounts can still sign in |
| S1 | The three centre password fields on mobile are hidden, with a show button |
| S3, S4 | Late answers are dropped after sign-out. Payment window, graduation, coach profile, staff lists, rescue and garage data are cleared |
| S6, S7 | Mobile opens only web pages and phone calls. The card form loads only from Paymob |
| S9 | The fake biometric check is gone |
| S14 | The console gets a short reason, not the whole error |
| S16 | The sales demo is not in a normal web build. It is still inside the mobile bundle |

**Phase 1**

| Item | Where |
| --- | --- |
| Loading store, in both API clients | `src/core/client/loadingStore.ts`, `useGlobalLoading.ts`. Nothing draws it yet |
| Shared design values | `src/core/utils/designTokens.ts`, and Tailwind names in `src/index.css` |
| Screen scaling, switched off | `src/core/utils/scaleSize.ts`, `SCALE_STRENGTH = 0` |
| `translate("common.close")` with values and Arabic plurals | `src/helpers/translate.ts`. Texts are in `src/core/data/text*En.ts` and `text*Ar.ts`, one pair per feature |
| Path aliases on web, mobile and in tests | `@components`, `@hooks`, `@theme`, `@helpers`, `@icons`, `@features` |

Left in Phase 1: `Icon`, which is in the component proposal, and the screenshot tool.

**Checks after this work:** types, lint and the shared code check pass. 97 tests pass: the 78 original ones and 19 new. One original test finds its request another way, because the student id is now hidden. Web and Android builds pass. In the web app I checked both languages, sign-in, sign-out and guest browsing by hand. **Nothing was checked on a phone.**

**Good to know**

- New words shown to users: "This account is suspended. Please contact Drevo." and the Arabic for it.
- A suspended centre can no longer open its portal, so it no longer sees the notice there with the administrator's reason.
- A suspended coach cannot delete their own account until an administrator lifts the suspension.
