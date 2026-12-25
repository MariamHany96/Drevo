# Student app redesign — what changed

Brand
- Inter (English) and Cairo (Arabic); `--font-sans` follows the page language.
- Official logo artwork in `src/assets/brand/` used by `DrevoLogo`.
- Header artwork `src/assets/brand/header-bg.jpg` (`.dm-brandhead`) used by the auth and Home headers.
- Onboarding photo `src/assets/brand/onboarding.jpg` on the welcome screen.

Sign-in and registration (`src/features/onboarding/`)
- `AuthLayout.tsx`: one header, card, step indicator, inputs and buttons for every auth screen.
- Registration: mobile number → code → "About you" (name, gender, experience, transmission, training area dropdown) → "You're all set" → Start your journey.
- Coach selection and goals steps removed from sign-up.

Home (`StudentLearnHome.tsx`, home section)
- Brand header, one next-step card (no Map button, no booking), 8 shortcuts (SOS moved here), readiness card for enrolled students, videos rows, coaches near you, after your licence.

Learn (`src/features/learn/theory/`)
- `LearnHub`: Videos / Signs / Exams, no progress UI.
- `TheoryVideoPlayer`, `TheoryReelsViewer`, `QuizRunner`: full-screen video, reels and quizzes.
- Progress dashboard moved to a screen opened from Home.
- `TheoryDashboard.tsx` is no longer used and can be deleted.

Payments
- All user-facing "Escrow" wording is now "Payment(s)" in English and Arabic.
- `EscrowLedgerDrawer` renamed to `PaymentsLedgerDrawer`. Server enum values (`ESCROW_HOLD`, `held_in_escrow`…) are unchanged.
