# Drevo frontend refactor

Read this file at the start of every session. It holds the decisions, what is done and what is left.

**Status, 28 December 2026:** the security fixes, Phase 1, the shared components (Phase 2), onboarding, account and profile, notifications, chat, and payments are done on `refactor/frontend`, on both apps. The bugs reported before payments that can be fixed inside the two apps are fixed. The ones found in payments are fixed too, except P2, which needs the server and is important (section 10, last part). What needs the server is open. Learn is next, after your review.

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
| S17 | Low | Mobile `disableFaceId` in `MobileAppContext.tsx`, used by the switch in the profile | Turning the app lock on asks for face or fingerprint, turning it off does not. Someone holding the phone while Drevo is open can switch it off. In the original too | Ask before turning it off, and keep the lock when that fails. Signing out and deleting the account stay as they are | Yes, one more step |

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

## 5. Bugs found in the audit

All are fixed: 2 and 5 as part of S4 and S1, the others on 28 December 2026.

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

1. The server: S2, S12, B3, B4 and the CSP in section 4. They are outside the approved exception, so nothing was changed.
2. The new words from 28 December, listed at the end of section 10.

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
- 27 December 2026: C1 to C6 in [REFACTOR-components.md](REFACTOR-components.md), all as suggested. `@playwright/test` 1.66.1 was added for development.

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
| S17 | Approved 27 December 2026. Turning the app lock off asks for face, fingerprint or the phone's code, and the lock stays on when that fails. Deleting the account still clears it without asking. New words: "Confirm to turn off the app lock" and "App lock is still on. We could not verify you. Try again.", with the Arabic for both. Not tried on a phone |

**Phase 1**

| Item | Where |
| --- | --- |
| Loading store, in both API clients | `src/core/client/loadingStore.ts`, `useGlobalLoading.ts`. Nothing draws it yet |
| Shared design values | `src/core/utils/designTokens.ts`, and Tailwind names in `src/index.css` |
| Screen scaling, switched off | `src/core/utils/scaleSize.ts`, `SCALE_STRENGTH = 0` |
| `translate("common.close")` with values and Arabic plurals | `src/helpers/translate.ts`. Texts are in `src/core/data/text*En.ts` and `text*Ar.ts`, one pair per feature |
| Path aliases on web, mobile and in tests | `@components`, `@hooks`, `@theme`, `@helpers`, `@icons`, `@features` |


**Checks after this work:** types, lint and the shared code check pass. 97 tests pass: the 78 original ones and 19 new. One original test finds its request another way, because the student id is now hidden. Web and Android builds pass. In the web app I checked both languages, sign-in, sign-out and guest browsing by hand. **Nothing was checked on a phone.**

**Good to know**

- New words shown to users: "This account is suspended. Please contact Drevo." and the Arabic for it.
- A suspended centre can no longer open its portal, so it no longer sees the notice there with the administrator's reason.
- A suspended coach cannot delete their own account until an administrator lifts the suspension.

### Phase 2 and pilot, 27 December 2026

**Shared components.** Both apps have the same set, in `src/components` and `apps/mobile/src/components`. The props are written once, in `src/core/types/components.ts`. All 133 icons go through `Icon` names, in `src/icons` and `apps/mobile/src/icons`. `Table` is web only.

**Pilot.** Splash, welcome and sign-in use them. The sign-in logic is one hook for both apps, `src/core/client/usePhoneSignIn.ts`, because the old code did the same thing twice. Each app connects it in `hooks/useLogin.ts`. The texts are in `textSignInEn.ts` and `textSignInAr.ts`.

| Check | Result |
| --- | --- |
| Web against the original, 42 pictures: 4 screen sizes, 2 languages, all states | No pixel changed |
| Web keyboard, paste and the requests sent | Same |
| Every shared web component: draws, has a name, works, in both languages | Passed |
| Mobile against the original, 32 states, drawn by a stand-in in a browser | Same requests, actions and vibrations. Small drawing differences only |
| Mobile on a real phone | **Not done.** Nothing here can run it |

**Things that did not fit the approved list.** They were kept exactly, not unified:

- A `display` text size: 32 on web and 31 on mobile, for the welcome title.
- Button variants `muted`, `glass`, `accent` and `dangerOutline`.
- Sign-in buttons have a corner of 12 and a glow. The welcome buttons have a corner of 14 and none.
- Sign-in buttons are 52 high with size 16 text. On mobile the usual large button is 54 with 15.
- Near twins: `#FFB020` and `#FFB547`, `#F5C2BE` and `#F5C2C0`.

**Small changes that nobody sees:** labels are tied to their inputs, icon buttons and code boxes have names for screen readers, and small words on mobile react to a touch near them.

**The global loader** is mounted in both apps but in this phase no request used it. Counting is now off unless a request asks for it, because the screens that have not moved show their own loaders. Each feature switches it on for actions without a spinner. On mobile it cannot cover a window that is already open, so buttons in windows keep their own spinner.

**Bug found, fixed on 28 December 2026:** on a web page 320 wide, the language button on the sign-in screen is cut off at the edge. The original has it too.

**Cost:** the first web download grew from 200 to 216 KB compressed, mostly because all icons and the texts are now in one place.

### How to compare screens

`npm run visual` compares the web screens with the pictures in `visual/screens`, taken from the original code. Use `npm run visual:update` only after a new look was approved. "Flaky" in the result is fine: Chrome sometimes smooths the edges of a few letters differently, also when the original is compared with itself, and the picture then matches on a second try. A real change fails three times. This was tested with one pixel of space, one letter and one shade of colour. The pictures belong to Chrome on Windows: another system draws letters slightly differently, so this is not part of the GitHub checks.

### Registration, 27 December 2026

**What moved.** Student and coach registration on both apps. The four screen files had 6,512 lines. They now have 329, plus shared pieces.

| Part | Where |
| --- | --- |
| The texted code: digits, waiting time, test code. Sign-in uses it too | `src/core/client/usePhoneCode.ts` |
| Name, phone and code, the same for students and coaches | `src/core/client/usePhoneRegistration.ts` |
| Student preferences and saving the account | `src/core/client/useStudentRegistration.ts` |
| Coach licence, car, schedule and sending the application | `src/core/client/useCoachRegistration.ts` |
| Connection to each app's account | `hooks/useStudentFlow.ts`, `hooks/useCoachFlow.ts` in each onboarding folder |
| `PhoneStep`, `StepScreen`, `ReadyScreen`, `ChoiceCards`, `AreaPicker` | `components/` in each onboarding folder |
| Texts | `textRegisterEn.ts`, `textRegisterAr.ts` |

| Check | Result |
| --- | --- |
| Web against the original, registration and sign-in, 4 screen sizes, 2 languages, all states | No difference |
| The data sent for codes, students and coaches, compared word for word | Same |
| Mobile against the original, 84 states in the browser stand-in | Same actions and data everywhere. 80 look the same, 4 differ by under 100 pixels in letter spacing or button edges |
| Mobile on a real phone | **Not done** |

**One tiny change in behaviour:** on the web, pasting a code now also clears the old "wrong code" message. Typing always did, and mobile did too.

**Kept as they were, though they differ from sign-in.** These are good candidates to unify later:

- Fields and the phone number have a corner of 14, in sign-in 12. Student and coach fields show the focus ring in two strengths.
- Code boxes are smaller and lighter than in sign-in.
- Errors come in four forms: with an icon at the top, with an icon in the middle, centred without an icon, and words only.
- Switched-off buttons are 55% visible, in sign-in on the web 50%.

**Left as it is:** `LocationPointsEditor`, the map in the coach registration. The centre and administrator pages use it too, so it moves with them.

### Account and profile, 27 December 2026

**What moved.** The student profile with its windows for editing, help and the guide, the account sheet, and the account actions (report, terms, delete). The six old files had 2,973 lines. Their screens now have 263, plus shared pieces.

| Part | Where |
| --- | --- |
| Changing and saving a profile | `src/core/client/useProfileEditor.ts` |
| Report a problem, delete the account | `src/core/client/useAccountActions.ts` |
| Turn on and test notifications | `src/core/client/usePushSettings.ts` |
| What the profile page says | `src/core/client/profileSummary.ts`, `src/core/data/profileHelp.ts` |
| Screens | Web `src/features/account`, `src/features/profile`. Mobile `src/screens/account`, `src/screens/profile` |
| Texts | `textAccountEn.ts`, `textProfileEn.ts` and the Arabic pairs |

On mobile the sheet left `components/` and the profile left `screens/student/`, so both apps have the same folders.

| Check | Result |
| --- | --- |
| Web against the original, 116 pictures: 5 screen sizes, 2 languages, all states | No difference |
| Requests for saving, reports, notifications, deleting and signing out | Same |
| Mobile against the original, 90 states in the browser stand-in | Same picture, actions and data in all |
| Registration and sign-in again, both apps | No new difference |
| Mobile on a real phone | **Not done** |

**New, from the approved exception:** signing out now uses the global loader, on every account including staff. It shows only when the server takes longer than 0.3 seconds.

**Added to the shared components:** `ListGroup`, `CountBadge`, three sizes of `ListItem`, a large `Switch`, `half` and `pill` for `Chip`, `mono` for `AppText`, and `look="raised"` for `Button`. The last one is the old button of the signed-in screens, with a soft shadow and grey while off. Most remaining screens use it.

**Changed in a shared component:** the mobile `Icon` turns arrows around in Arabic with a frame around them, not on the drawing. The original profile did it that way.

**Bugs found.** All are in the original too, and all were fixed by 28 December 2026:

- Web, Arabic: the arrow of a closed help question points the wrong way.
- Web: the profile picture is a rounded square inside a circle, so white lines show above and below it and the verified tick is cut off.
- Web, tablet and desktop: the icon in "I already have an account" is squeezed.
- Mobile: the notifications label says "Ready" also after the person refused them.
- Mobile: the app lock stays on after signing out. If the person has removed face and fingerprint from the phone, Drevo stays locked, also after signing in again, until they set one up.
- Both: "Enable" and "Test" notifications show a spinner at the same time, although only one was pressed. This is against the rule of one loader. Changing it is visible, so it needs a yes.

**Not moved:** `PWAInstallButton`, the install banner on the web. It belongs to the platform code and the sign-in screens show it too. The payments and notifications windows open from here but move with their own features.

### Notifications, 27 December 2026

**What moved.** The full page on the web and the sheet on mobile. The two old files had 456 lines. The page, the sheet and their cards now have 58, plus a hook on each app and shared pieces. On mobile it left `components/` for `src/screens/notifications/NotificationsSheet.tsx`. The web file keeps its name until Phase 4.

The two apps show notifications differently: other titles, icons, times and actions. That was kept, so each app has its own `hooks/useNotifications.ts`. Only the texts are shared, in `textNotificationsEn.ts` and `textNotificationsAr.ts`.

| Check | Result |
| --- | --- |
| Web against the original, 36 pictures: 5 screen sizes, 2 languages, all states, and under the mouse | No difference |
| Requests for reading one, reading all and clearing, for students and coaches | Same |
| Mobile against the original, 12 new states in the browser stand-in | Same picture, actions and data in all |
| Profile, account, registration and sign-in again, both apps | No new difference |
| Mobile on a real phone | **Not done** |

**Added to the shared components:** `look="page"` for `EmptyState`, `headerEnd` for windows on mobile, `clear` for `Button`, `bordered` and `iconColor` for `IconButton`, `iconSize` for `Link`. The large `Switch` on the web now draws "on" at the right in Arabic too, as this page did.

**Global loader:** not used here. The app changes the list at once and tells the server quietly.

**Bugs found.** All are in the original too. All were fixed by 28 December 2026:

- **Fixed on 27 December 2026 with approval, in its own commit. Mobile, important: coaches never saw their notifications.** The coach screen asks for the role `instructor`, but the server sends `independent_driver` or, for coaches of a centre, `center_driver`. The list now takes both, as on the web. "Mark all" marks the coach's list, which it could not do before. `tests/mobileNotifications.test.ts` covers it. Not tried on a real phone.
- Mobile: pressing a notification only marks it as read. The web also opens the lessons or requests.
- Mobile: the time is shown in world time, two or three hours behind Cairo. The web shows Cairo time.
- Web: "Push notifications enabled" also appears after the person refused them.
- Web: "Clear all" hides the list only until the page is loaded again. The server keeps them.
- Web: unread cards were meant to have a light blue background, but it never shows.

### Chat, 27 December 2026

**What moved.** The window where a student and a coach or centre agree where to meet. Both apps had their own copy of the same logic. It is now one hook, `src/core/client/useBookingChat.ts`. Each app adds only its own location, vibration, scrolling and live news in `hooks/useChat.ts`. The five meeting places and four quick answers are in `src/core/data/chatPresets.ts`, the texts in `textChatEn.ts` and `textChatAr.ts`. On mobile the window left `screens/modals/` for `src/screens/chat/`. The name of the window stays until Phase 4.

**Decision, approved:** the chat follows the language of the app. Before, the centre portal on mobile always showed it in Arabic, because it did not pass the language. The `isRtl` prop is gone from all callers.

| Check | Result |
| --- | --- |
| Web against the original, 54 tests: 5 screen sizes, 2 languages, all states, and under the mouse | No difference |
| Requests for writing, places, quick answers and location, and how often it asks for news | Same |
| Mobile against the original, 40 states in the browser stand-in | Same picture, actions and data in all |
| All earlier screens again, both apps | No new difference |
| Mobile on a real phone | **Not done** |

**Added to the shared components:** `SuccessStrip`; `look="suggestion"` for `Chip`; `glass` for `Badge`; `soft`, `textWeight` and `iconSpins` for `Button`; `primary`, `onColor`, `submits`, `iconSpins`, `iconTurns` and `tooltip` for `IconButton`; `url` and `white` for `Link`; `look="chat"` and `onSubmit` for `TextInput`; `plain` for `EmptyState`; `compact` for `ErrorState`; `medium` for `Loader`; `turns` for `Icon`. New colours, all with the exact old values: `mint`, `mintSoft`, `mintBorder`, `mintIcon`, `mintInk`.

**Accessibility, without a visible change:** names for the refresh, close and send buttons, and for the window. On the web the small places and quick answers can be pressed in an area 44 high. On mobile they are 24 to 27 high and react 6 above and below, so about 36 to 39. Reaching 44 there needs higher rows, which is visible.

**Global loader:** not used here. Sending turns the send button off, and the refresh every 3 seconds must stay silent.

**Bugs found.** All are in the original too. All were fixed by 28 December 2026:

- **Fixed on 28 December 2026 with approval. Both, important: a message that was refused looked sent.** The app said "Delivered with instant notification" and emptied the field. Now the words stay in the field, and a red note above it says that the message was not sent and why. It also shows when there is no connection, where nothing was said before. New texts: `chat.notSent`, `chat.tryAgain`.
- **Fixed on 28 December 2026 with approval. Web, important: older messages could not be read in peace.** The list jumped to the end every 3 seconds. Now it moves only for a new message, as on mobile, or when the reader is already at the end.
- Both: pressing a place or a quick answer also empties what was being typed in the field.
- Both: the time of a message is world time, two or three hours behind Cairo.
- Both: every message shows two ticks, whether it was read or not.
- Both: a place that was just sent shows without its coloured box for up to 3 seconds, because the server's first answer names its type differently.
- Both: the quick answer about the car always says the same silver Nissan and plate, whoever sends it.
- Mobile, Arabic: the rows of places and quick answers start at their end, so the first ones are out of sight.
- Web: while the chat first loads, the refresh button turns and a loader shows in the middle. This is against the rule of one loader. Changing it is visible, so it needs a yes.

### All reported points, 28 December 2026

You asked for every reported point to be fixed without more questions. These were done inside the two apps:

| Area | What changed |
| --- | --- |
| Chat | Cairo time. One tick on the reader's own messages, two only when read. A sent place keeps its coloured box. A place or quick answer leaves the typed words alone. One loader. On mobile the rows begin at the right in Arabic and can be pressed in an area 44 high |
| Chat, quick answers | The invented silver Nissan and navy t-shirt are gone. A coach sends the car from their own profile, a student asks which car it is |
| Notifications, mobile | Cairo time. Pressing one opens the lessons, coaches or requests, as on the web |
| Notifications, web | "Clear all" is remembered in this browser. The switch says so when notifications are blocked. Unread cards have the light blue that was meant for them |
| Account and profile | Web: the arrow of a help question in Arabic, the profile picture, and squeezed icons in all buttons. Mobile: "Denied" shows after refusing, also after a restart. Both: only the pressed notifications button shows a spinner |
| App lock | Signing out turns it off, after the account has left the screen. A session that ends by itself keeps it on |
| Sign-in, web | On screens 320 wide the logo gives way, so the language button is whole. English had the same fault |
| S5 | The phone number is no longer stored for the app lock, and an old one is removed. Signing out clears gender and booking preferences. Learning progress is kept apart for each account, instead of being deleted or shown to the next person. What a visitor did moves to the first account that signs in and has none |
| S8 | A mobile release build refuses a server address without https |
| S10 and bug 4 | The message no longer shows the server address or a setting that does not exist |
| S11 | Mobile uses the location on opening only when it was allowed before. The question comes with the location button. The web already did this |
| S13 | Android no longer copies the app's storage to a backup |
| Bugs 1 and 3 | Mobile reports refused platform settings. A rescue request no longer carries an invented phone number |

The unused face sign-in of the web context was removed: it only stored a phone number.

**New words:** `chat.quickCar`, `chat.quickAskCar`, `chat.quickWaiting`, `chat.delivered`, `chat.read`, `notifications.pushRefused`, and the message of S10. Each has English and Arabic.

**Left as it is:** the server never marks a message as read, so two ticks will not appear until it does. "Clear all" is remembered only in the browser where it was pressed, because the server has no way to clear.

| Check | Result |
| --- | --- |
| Tests | 105 pass, 6 of them new |
| Web comparison, all 322 tests | Pass. The pictures with a wanted change were replaced and checked by eye, the rest are the ones from the original |
| Mobile chat, notifications, account and lock in the browser stand-in | Work as described |
| Types, lint, smoke, web and Android builds | Pass |
| Mobile on a real phone | **Not done.** Most important there: app lock, location and notification permissions |

### Payments, 28 December 2026

**What moved.** The payment window and the payment history, which opens from the profile and the lessons screen. The coach's earnings move with the coach screens. The rules of paying are now one hook, `src/core/client/usePaymentCheckout.ts`, and the history another, `usePaymentHistory.ts`. Each app adds only copying or sharing, vibration and the address of the card form. The screens are in `src/features/payments` and `apps/mobile/src/screens/payments`. `EscrowLedgerDrawer` is now `PaymentHistoryWindow`. The four old files are gone, 3,599 lines in all.

| Check | Result |
| --- | --- |
| What is sent, for every way to pay: body, address and the key that stops double charging | Same as the original |
| When a payment is checked (every 4 or 20 seconds), confirmed, failed, repeated after a lost connection | Same |
| Web pictures, 5 sizes, 2 languages, all states, and under the mouse | 114 tests. 16 pictures were replaced after checking, see below |
| Mobile in the browser stand-in, 39 states in 2 languages | Same actions and data in all. Same picture, except for the notes below |
| Mobile on a real phone, and a real payment with Paymob, a wallet or Fawry | **Not done** |

**The 16 replaced web pictures.** Thirteen show the same positions, measured to 1/64 of a pixel, with the words drawn half a pixel higher or lower (waiting for a payment on a desktop, and the buttons there under the mouse). The other four, on narrow screens, have the small shield at its full size. It used to be squeezed next to a long name.

**Small differences on mobile:** in Arabic the line under the filters of the history goes all the way across, and the row begins at the right. The filters and the code can be pressed in an area 44 high.

**Added to the shared components:** `look="payment"` for `Button`, `TextInput` and `ErrorState`; `code`, `url` and `tooltip` for `Button`; `canvas`, `blue` and size 28 for `IconButton`; `filter` for `Chip`; `waiting`, `muted`, `mutedStrong`, `settled` and `small` for `Badge`; `muted`, `settled` and `compact` for `Card`; `framed` for `EmptyState`; `iconSize` for `Modal`; `widest` and the size `code` for `AppText`. Colours kept apart from their near twins: `blue`, `amberDeep`, `emeraldBorderLight`, `crimsonHoverDark`, `inkHoverLight`, `canvasHover`.

**Accessibility, without a visible change:** the window has a name and is announced as a window, the chosen way to pay is announced, labels belong to their fields, errors are read aloud, and the copy button on mobile has a name.

**Global loader:** not used. Paying and checking show their own spinner in the button.

**Bugs found.** All are in the original too. All except P2 were fixed with approval on 28 December 2026:

- **P1, fixed. Both, important: after "Change Method", paying again with the same method showed no card form or wallet link.** The server answers a repeated key without the address of the form. The app now keeps the first answer and shows it again, without a new request, so there is no second payment. When the answer with the card form was lost with the connection, the app starts a new payment once. The lost one cannot be paid, because nobody has its form.
- **P2, open, needs the server. Both, important: two payments for one package can be open at once.** "Change Method" does not cancel the first one, and a Fawry code stays valid for 72 hours. Someone could pay both. Going back to the same method no longer adds a payment, but another method still does. The server should cancel the earlier payment, or refund it when both arrive.
- P3, fixed. Mobile: pressing a code in the history said "Verified hash", but nothing was copied or verified. It now opens the share window, which can copy.
- P4, fixed. Both: "Pay" could be pressed before the ways to pay had loaded, and when none is available. It is dimmed until the chosen one is ready.
- P5, fixed. Web: the green tick after copying shows only when the browser really copied.
- P6, fixed. Mobile: the InstaPay address showed a tick before anything was shared. Both places have a share icon now and no tick, because Android does not say whether something was shared. Real copying needs a new dependency (`expo-clipboard`).
- P7, fixed. Security, low: mobile opened any web address the server gave as the card form. Both apps now accept only Paymob's own page, and only https for the wallet.
- **P8, fixed. Both, important: a payment that was not made could show "Booking confirmed".** It happened when the connection was lost and "Pay" was pressed again while the server was still talking to the bank. Only "paid" shows the receipt now.

**New words to check:** `payments.waitingRequest`, `payments.waitingCode`, `payments.shareAddress`, `payments.shareCode`, in both languages.

| Check of the fixes | Result |
| --- | --- |
| 7 new tests in 2 languages. The 6 for P1, P4, P5 and P8 failed before the fixes | Pass |
| Web pictures | Same, except "Pay" is dimmed when no way to pay is available |
| Mobile in the browser stand-in: changing the method, unsafe address, no methods, sharing | Works as described |
| On a real phone, and with a real payment | **Not done** |

## 11. Remaining work

1. P2 of payments on the server. Learn, coach, centre, admin, life, demo.
2. Phase 4 cleanup: old `Button`, `DrevoButton`, `TextInputField` and unused files.
3. Open security items: S2, S12, B3, B4 and the CSP need the server. S15 has no fix yet.
4. A run through both languages on real phones.
