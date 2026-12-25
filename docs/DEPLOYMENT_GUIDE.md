# Deployment guide

Do staging first, with test payments. Move to production only after the checklist at the end.

## 1. Before anything: old keys and data

Your old source code contained these. Treat them as known to others.

| What | What to do |
| --- | --- |
| Google / Firebase web API key and project details (in `firebase-applet-config.json`, the push worker and other files) | In Google Cloud → APIs & Services → Credentials: create a new key, restrict it to your web address and to the APIs you use, then delete the old one |
| Old Firestore rules that made one personal email an administrator | In the Firebase console → Firestore → Rules: this version does not use Firestore. If nothing else does, publish rules that deny everything |
| `drivemate.db` inside `Drevo-Student-App-Redesign.zip`, with student rows and SMS logs | Delete the archive from places where others can open it. If the old repository was ever public, make it private |
| Any old server that is still running | Take it offline. It had an open "delete everything" address and no sign-in checks |

Start a **new** GitHub repository from this ZIP. The old repository keeps old keys in its history.

## 2. Hosting

You need:

1. A host that runs Node 22 or a Docker image all the time, with one instance to begin with. Live updates and jobs need a process that does not sleep.
2. PostgreSQL 16 or newer with daily backups and point-in-time recovery.
3. HTTPS and a domain.

Pick a region with low delay from Egypt. Ask a lawyer whether personal data may be kept outside Egypt (Law 151 of 2020).

### With Docker

```bash
docker build -t drevo --build-arg VITE_TERMS_URL=https://… --build-arg VITE_PRIVACY_URL=https://… .
docker run --env-file production.env drevo node server/scripts/migrate.ts up
docker run --env-file production.env -p 3000:3000 drevo
```

The image itself could not be built during this work, because the workspace could not download base images. The same steps were run by hand: production packages only, built files, real PostgreSQL 16. Build it once on staging before you rely on it.

### Without Docker

```bash
npm ci && npm run build && npm prune --omit=dev
npm run db:migrate
npm start
```

## 3. Settings

| Setting | Staging | Production |
| --- | --- | --- |
| `NODE_ENV` | `production` | `production` |
| `APP_ENV` | `staging` | `production` |
| `APP_URL` | your address | your address |
| `TRUST_PROXY` | `1` behind one proxy | same |
| `DATABASE_URL`, `DATABASE_SSL=true` | staging database | production database |
| `PAYMENT_MODE` | `mock` | `live` |
| Paymob keys | – | required |
| One SMS provider | optional; without it the code is in the server log | required |

Keep them in the host's secret store, not in a file in the repository. The server lists what is missing and refuses to start. `VITE_…` settings are read when the web app is **built**, not when it runs.

Create the first administrator on the server, without `--no-2fa`:

```bash
npm run admin:create -- --email you@example.com --name "Your name"
```

Check: `GET /api/health` (alive) and `GET /api/health/ready` (database ready).

## 4. Paymob

1. In the Paymob dashboard take the API key, HMAC secret, card integration ID and iframe ID. Wallet and kiosk integrations are optional.
2. Set the *transaction processed* callback to `https://YOUR-DOMAIN/api/payments/paymob-webhook`.
3. With Paymob **test** keys on staging and `PAYMENT_MODE=live`, try: success, declined card, closing the page, paying after 10 minutes, and a refund.
4. Check that the finance page in `/admin` shows the same amounts as Paymob.

Fawry needs `FAWRY_BASE_URL`, `FAWRY_MERCHANT_CODE`, `FAWRY_SECURITY_KEY` and the callback `/api/payments/fawry-webhook`. For InstaPay set `INSTAPAY_MERCHANT_IPA`; an administrator confirms each transfer.

## 5. SMS, push and maps

- **SMS:** fill in one provider and register the sender name with it. Send codes to numbers on all four Egyptian networks.
- **Web push:** create a Firebase project, set the `VITE_FIREBASE_…` values and a service account.
- **Mobile push:** upload the Firebase key (Android) and the Apple key (iOS) with `eas credentials`.
- **Maps:** use one key per platform, each restricted.

## 6. Mobile apps

1. Decide the app identity **before the first store upload**; it can never change. It is `app.drivemate.egypt` in `apps/mobile/app.json`. The old project also contained `com.mariamhany.drevoplatform`.
2. Create Expo, Google Play and Apple Developer accounts in the company's name.
3. Run `eas init` in `apps/mobile` if the Expo project in `app.json` is not yours.
4. Set the `EXPO_PUBLIC_…` values as EAS environment variables.
5. `eas build --profile preview --platform android` gives an APK to test on phones.
6. `eas build --profile production --platform all`, then `eas submit`.

The stores will ask for a privacy policy, terms, a support address, a test account for the reviewers and the data-safety form. Account deletion is in the app under Profile.

## 7. Watch it

- Send the server's log lines to a log service. Alert on `"level":"error"`, `job_failed`, and an answer from `/api/health/ready` that is not 200.
- Schedule `npm run db:backup` daily and copy the files to another provider.

## 8. Before real customers

- [ ] Old keys replaced and old servers offline
- [ ] Paymob test cases passed on staging, then one real payment and one real refund
- [ ] SMS codes arrive on all networks
- [ ] Main journeys tried on at least 3 Android phones and 2 iPhones, in Arabic and English
- [ ] Restore of a backup rehearsed
- [ ] Privacy policy, terms and refund rules approved by a lawyer and linked in both apps
- [ ] Independent security test done
- [ ] Someone answers the support phone and the problem reports
