# Component proposal (Phase 2)

**Status: approved on 27 December 2026 and built.** What was added while building is in [REFACTOR.md](REFACTOR.md), section 10.

How to read it:

- Web and mobile get the same props. Each app has its own file, because web is React with Tailwind and mobile is React Native.
- Every value below exists in the apps today. Where the two apps differ, both values are shown and **each app keeps its own**.
- Counts come from [REFACTOR-inventory.md](REFACTOR-inventory.md).
- Text is passed in already translated: `text={translate('booking.confirm')}`.

## Icon

```tsx
<Icon name="arrowBack" size="medium" color="primary" />
```

| Prop | Values |
| --- | --- |
| `name` | A typed list of the 133 icons in use, all from Lucide. Our names are camelCase, mapped in one file |
| `size` | `tiny` 12, `small` 14, `medium` 16, `large` 18, `xlarge` 20, `huge` 24. A number is allowed for the rarer sizes (10, 11, 13, 15, 17, 22, 26, 28, 32) until you decide to merge them |
| `color` | `primary`, `ink`, `inkSecondary`, `inkMuted`, `white`, `success`, `warning`, `danger`, or `inherit` |
| `label` | Optional. Without it the icon is hidden from screen readers |

Only arrows and sideways chevrons flip in Arabic. Some screens already swap or flip them by hand. I will remove that in the same step, so nothing flips twice.

The lesson illustrations, road signs, charts and progress rings stay as they are. They are drawings, not icons.

## AppText

| `size` | Font size | Line height today |
| --- | --- | --- |
| `micro` (extra) | 10 | 14 or automatic |
| `caption` | 11 | 16 or automatic |
| `body`, the default | 12 | 18, 16 or automatic |
| `label` | 13 | 18 or automatic |
| `bodyLarge` | 14 | 20 |
| `bodyXLarge` (extra) | 15 | 22 |
| `subtitle` | 16 | 22 or automatic |
| `titleSmall` (extra) | 17 | 24 |
| `titleMedium` (extra) | 18 | 24 |
| `title` | 20 | automatic |
| `titleLarge` (extra) | 22 | 28 |
| `heading` | 28 | 34 |

Other props: `text`, `weight` (`regular` to `black`), `color`, `align` (`start`, `center`, `end`), `numberOfLines`, `lineHeight`.

- **The seven sizes in your brief are not enough** without changing how screens look. The five marked "extra" keep today's design.
- **Line height is not the same everywhere for one size.** Each size gets its most common one. `lineHeight` keeps the exceptions as they are.
- Rarer sizes such as 9, 12.5 and 19 are listed per screen when it is moved, and you decide then.
- Mobile keeps the system font. Web keeps Inter and Cairo.

## Button

| Prop | Values |
| --- | --- |
| `text`, `onPress`, `disabled`, `fullWidth` | |
| `variant` | `primary`, `secondary`, `outline`, `text`, `danger`, plus the extras `success` and `dark` |
| `size` | `small`, `medium`, `large`, plus the extra `xsmall` |
| `startIcon`, `endIcon` | Icon names |
| `loading` | Shows its own spinner and keeps the request out of the global loader |

| Size | Web: height, text | Mobile: height, text |
| --- | --- | --- |
| `xsmall` | 38, 12 | 34, 11 |
| `small` | 42, 12 | 40, 12 |
| `medium` | 48, 14 | 46, 14 |
| `large` | 52, 15 (16 on wider screens) | 54, 15 |

**The hard part:** there are 406 distinct button styles on web and 262 on mobile, though many of these are cards, tabs or chips that only happen to be clickable. The shared button cannot cover them all without visible changes. For each screen I will:

1. Use `Button` where the style already matches.
2. Use `Card`, `Chip`, `Tabs` or `ListItem` where the thing is not really a button.
3. List the rest with "today" and "nearest variant" for you to decide. Until then they keep their look through a `height` and `radius` override.

## Other components

| Component | Main props | Comes from today |
| --- | --- | --- |
| `IconButton` | `icon`, `accessibilityLabel` (required), `size` 32, 36, 40 or 44, `variant`, `onPress` | Many hand-made ones. Smaller sizes get a 44 touch area with no visible change |
| `TextInput` | `label`, `value`, `onChange`, `placeholder`, `error`, `hint`, `startIcon`, `multiline`, `disabled`, `direction` | `TextInput` (web), `TextInputField` (mobile) |
| `PasswordInput` | As `TextInput`, plus show and hide | Web portals, and the new mobile fields |
| `PhoneInput` | `value`, `onChange`, `error` | Login and both registration flows |
| `OTPInput` | `length`, `value`, `onChange`, `error` | Same three flows |
| `SearchBar` | `value`, `onChange`, `placeholder`, `onClear` | Coach, centre and admin lists |
| `FormField` | `label`, `error`, `hint`, children | 175 separate web labels |
| `Checkbox` | `checked`, `onChange`, `label` | 6 uses, web only |
| `Switch` | `value`, `onChange`, `label` | 1 on each app |
| `Select` | `label`, `value`, `options`, `onChange`, `error` | 31 on web. Mobile has none and uses chips |
| `Loader` | `size`, `color` | 20 spinner uses on each app |
| `Skeleton` | `rows` or `height` | Web only today |
| `EmptyState` | `icon`, `title`, `description`, `actionText`, `onAction` | Web has one, mobile makes its own |
| `ErrorState` | `message`, `onRetry` | `ErrorBanner` on web |
| `Toast` | `text` | One per app, in the app root |
| `Alert` | `title`, `message`, `confirmText`, `onConfirm` | 9 system alerts on mobile, which stay system alerts |
| `Modal` and `BottomSheet` | `isOpen`, `onClose`, `title`, `subtitle`, `footer`, children | `Modal` (web), `DrevoModal` (mobile), and many hand-made ones |
| `Card` | `padding`, `tone`, `onPress` | `Card` on web, plain styles on mobile |
| `Avatar` | `src`, `name`, `size`, `verified` | One on each app |
| `Badge`, `Chip` | `text`, `tone`, `icon`; `Chip` adds `selected` and `onPress` | Repeated by hand everywhere |
| `Divider`, `ListItem`, `AppImage` | Small, usual props | Repeated by hand |
| `ScreenContainer`, `Header`, `Tabs` | `title`, `onBack`, `tabs`, `activeTab`, `onChange` | `MobileTopHeader`, `CobaltWaveHeader`, bottom tabs |
| `Title`, `Link`, `TermsAndConditions` | As in your brief | Repeated by hand |
| `DrevoLogo` | Unchanged, never mirrored | One on each app |
| `Table` (extra) | `columns`, `rows`, `emptyState` | 9 tables, web only |

## GlobalLoader

- One, at the root of each app, built on `Loader`. It blocks a second press and tells screen readers that the app is busy.
- It reads the loading store, which is already built and connected.
- **Shown for:** changes a person starts, such as booking, saving or cancelling.
- **Not shown for:** loading data, chat refresh, payment status checks, push registration, marking messages as read, or any button with its own spinner.
- It appears only after 300 ms, so quick answers do not flash.

**Look:** a dimmed background in today's window colour (`#0A1230` at 56% on mobile, 60% on web) with a white 64 px card and a blue spinner. This is new, so please confirm it.

**Existing loaders:** I would replace none for now. Most are inside buttons, and the few that fill an area stand for data loading, which the global loader does not show.

## Skipped

| Component | Why |
| --- | --- |
| `RadioButton` | One use, on web |
| `DatePicker`, `TimePicker` | Web has 2 of each, using the browser's own. Mobile has none |

## Decisions

| # | Question | Suggestion |
| --- | --- | --- |
| C1 | Keep the extra text sizes and button variants? | Yes. Without them the design changes |
| C2 | Keep each app's own button sizes and `secondary` colour? | Yes |
| C3 | Is the look of the global loader right? | Yes |
| C4 | Skip the three components above? | Yes |
| C5 | Pilot: sign-in and onboarding? | Yes |
| C6 | Install `@playwright/test` for screenshot comparison? | Yes, see below |

**About C6.** `@playwright/test` opens the web app in a browser, takes pictures of each screen and compares them with earlier ones. It is a development tool only and never reaches users. It can use the Chrome already on this computer, so no extra browser is downloaded. The "before" pictures come from the original code on `main`.

It covers **web only**. Mobile has to be checked by hand on a phone or emulator, and neither is set up here.
