# Window Guardian app

Guardian phone app for the Automated Window Fall Prevention System, built with Expo SDK 58.
It currently runs on mock data: no Raspberry Pi, camera or real push notifications yet.

## Run it

```
cd app
npm install
npx expo start
```

Press `w` for the browser, or scan the QR code with a phone on the same Wi-Fi.
`npm run typecheck` checks the code.

## Where things are

- `src/app/` – screens (Home, Activity, Blind, Settings, Critical alert, Lock screen preview)
- `src/components/` – shared pieces, including the window illustration
- `src/theme.ts` – colours and fonts from the handoff
- `src/data/mock.ts` – sample windows, guardians and alerts
- `src/state/reducer.ts` – pretend Pi: blind movement, alerts, faults and safety locks

Use **Settings → Demo controls** to trigger alerts. Data resets when the app restarts.

## Behaviour that differs from the handoff

- The second sensor is mmWave radar, not a distance sensor. Its status field is `radar`.
- No automatic phone call. After 60 s everyone is alerted again.
- Guardians have a phone number, used by "Call guardian" to open the phone's dialer.
- Raise, Pause and turning protection off are locked while a child is near.
- Emergency release always works and turns automatic protection off until someone turns it on.
