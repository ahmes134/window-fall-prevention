# Window Guardian: Guardian App Developer Handoff

Build spec for the guardian mobile app of the Automated Window Fall Prevention System (capstone). Source design: "Window Guardian App Wireframes" → row "Guardian app v2 · blue bear theme" (https://claude.ai/artifact/9sgB5T31wTRTp6oZo26TZv). Everything below marked **(proposed)** is not decided yet.

---

## 1. What the app does

- Shows each protected window's status (window open/closed, blind position, child zone, sensor health).
- Receives alerts from the Raspberry Pi and delivers them by priority level.
- Lets an adult lower/raise the blind, pause protection, and do an emergency release.
- Keeps an activity log of past and open alerts.

**The app is never in the safety path.** The Pi and ESP32 deploy the blind on their own. A lost Wi-Fi link can delay a notification, never deployment.

## 2. System context

```
Camera ──► Raspberry Pi ──UART──► ESP32 ──► DC motor ──► zebra blind (the barrier)
               │                    ▲── UART ── mmWave radar (HLK-LD2410C)
               └──Wi-Fi──► Guardian app
```

| Link | Transport | Carries |
| --- | --- | --- |
| Pi ↔ ESP32 | Wired UART (Pi GPIO 14/15) | DEPLOY, RETRACT, STATUS (including radar presence), heartbeat, ACK |
| Pi ↔ app | Home Wi-Fi | Events, status updates, app commands |

The radar connects to the ESP32, not the Pi, so the system can still sense someone near the window if the Pi fails. The radar cannot tell a child from an adult; the camera model does that.

**Failure behaviour** (timings are placeholders, to be set during testing):

| What fails | What the blind does | Alert |
| --- | --- | --- |
| Radar does not confirm a child the camera sees | Lowers anyway. The radar never cancels a camera detection. | Critical |
| Radar | Pi and camera still trigger it | Fault |
| Pi, camera or UART link (no heartbeat for 3 s) | ESP32 treats anyone the radar detects as a child and lowers it | Fault, raised by the app itself if the Pi is down |
| Pi link and radar together | ESP32 lowers it and keeps it down until an adult releases it | Fault |

Obstruction detection stays active in every case, and the red manual release tab always works. After a release, the ESP32 does not lower the blind again until an adult turns protection back on. An adult's pause is also respected.

**Privacy requirement:** no images leave the device/home network. The "Live camera" view must stream on the local network only (or show a detection snapshot that never leaves the Pi). Nothing goes to a cloud server.

## 3. Screens

Bottom tab bar (in this order): **Home · Activity · Blind · Settings**. Two extra screens open from notifications: **Lock screen notifications** and **Critical alert**.

### 3.1 Home
- Header: app icon (blue bear) + "Window Guardian"; bell button → Activity.
- Status headline: "All clear" + "Automatic protection on · N windows".
- Window card (one per window): name, status pill (e.g. "Window open" in warning colour), window illustration showing the blind position, three stats: Blind (Up / x% / Down), Child zone (Clear / Detected), Sensors (All OK / fault name).
- Compact row for other windows: name + "Window closed · blind up".
- Primary button: "Lower blind now".

### 3.2 Activity
- Filter chips: All · Critical · Warning · Fault (Info shows under All).
- Grouped by day (TODAY, YESTERDAY).
- Each row: coloured dot + level label (e.g. "CRITICAL · OPEN", "FAULT · FIXED"), time, title, one-line detail (who acknowledged it, duration).
- Open critical alert row → Critical alert screen.

### 3.3 Blind (control)
- Back button + title "Blind".
- Window selector (segmented): Nursery / Living room.
- Window illustration with live blind position; "60% lowered" + "Path clear" (or obstruction state).
- Buttons: Lower (primary), Raise (outline).
- Toggle: Automatic protection ("Lowers the blind when a child is near").
- Row: Pause for 15 min ("For supervised time") — sends a Warning to all guardians.
- Emergency release card (red border): "Unlocks and raises the blind right away. No connection? Pull the red tab on the blind's bottom bar." Button: **Hold 3 s to release** (press-and-hold, not a tap). Every release is logged and notifies all guardians.

### 3.4 Settings
- ALERTS GO TO: guardian list (name, role, phone number for "Call guardian"), "+ Add guardian".
- NOTIFY ME WHEN:
  - A child is near a window — Always on (locked)
  - The blind lowers — Always on (locked)
  - The blind is blocked — Always on (locked)
  - A sensor or motor fails — Always on (locked)
  - A window opens — toggle (default on)
  - Daily summary — toggle (default off)
- IF NO ONE RESPONDS: "Alert everyone again after 60 s" toggle (critical only); Quiet hours (22:00–07:00, critical still sounds) → Edit.

### 3.5 Lock screen notifications
Push notifications with the bear icon, level label in its colour, title, one-line body. The critical one has actions **I'm on it** and **View camera**. Examples:
- CRITICAL: "Child near Nursery window" / "Lowering the blind now."
- CRITICAL: "Blind closed and locked" / "Nursery · position confirmed."
- WARNING: "Nursery window opened" / "Blind is up and ready."
- FAULT: "Blind motor not responding" / "Living room · the blind can't lower on its own."

### 3.6 Critical alert (full screen)
- Red header: "CRITICAL · 10:42:07", "Child near Nursery window", "The blind is closed. Please go to the room."
- Live camera panel (local network only) with LIVE badge.
- Response steps with ✓ / … and seconds: Child detected (camera and radar sensor agree) → Blind lowered (path was clear) → Blind closed and locked (position sensor confirmed) → Waiting for a guardian (alerts everyone again in N s).
- Buttons: **I'm on it** (acknowledge, primary), Call guardian (pick another guardian; opens the phone's own dialer, no calling service), Raise blind (→ Blind screen).

### 3.7 Not designed yet (needed before testing)
First-time setup: sign in → pair with the Pi (QR code or Bluetooth) → connect the Pi to home Wi-Fi → name the window → calibrate blind top/bottom limits → set the child zone on the camera view → guided test (walk-up, obstruction) → invite guardians. Settings also needs a "Windows" section (add, recalibrate).

## 4. Notification priority levels

| Level | Triggers | Delivery | If ignored | Can mute |
| --- | --- | --- | --- | --- |
| Critical | Child near the window · blind lowered · blind blocked | Sound through Do Not Disturb · full-screen alert · all guardians | Repeats every 30 s · alerts everyone again after 60 s | No |
| Warning | Window opened · protection paused | Standard push with sound | One reminder after 10 min | During quiet hours |
| Fault | Sensor, motor or UART link fails · no status from the Pi | Push with sound · banner on Home until fixed | Hourly reminder | Snooze only |
| Info | Daily summary · self-test passed · blind raised by an adult | Silent · Activity log only | Nothing | Yes |

- Timings are placeholders, to be set during testing.
- Critical alerts stay open until a guardian taps "I'm on it"; log who responded and how fast.
- **Heartbeat:** if the app stops receiving status from the Pi for [X] s, the app raises a Fault on its own.

## 5. Pi → app messages (proposed)

JSON over a local connection (e.g. MQTT or WebSocket on the home network — to decide).

```json
{ "type": "event", "id": "evt_0142", "level": "critical", "code": "CHILD_NEAR",
  "window": "nursery", "time": "2026-12-09T10:42:07", "detail": "Camera and radar sensor agree" }

{ "type": "status", "window": "nursery", "windowOpen": true, "blindPercent": 0,
  "childZone": "clear", "autoProtection": true, "sensors": { "camera": "ok", "radar": "ok", "motor": "ok", "uart": "ok" },
  "time": "2026-12-09T10:31:00" }
```

Event codes: CHILD_NEAR, BLIND_LOWERED, BLIND_LOCKED, BLIND_BLOCKED, WINDOW_OPENED, PROTECTION_PAUSED, SENSOR_FAULT, MOTOR_FAULT, UART_FAULT, BLIND_RAISED, SELF_TEST_PASSED, DAILY_SUMMARY.

App → Pi commands: `LOWER`, `RAISE`, `EMERGENCY_RELEASE`, `SET_AUTO {on|off}`, `PAUSE {minutes}`, `ACK {eventId}`.

## 6. Visual design tokens

| Token | Value |
| --- | --- |
| Font | Inter (400/500/600/700) |
| Background | #F3F8FB |
| Card | #FFFFFF, radius 20 px, no border |
| Divider | #E1ECF2 |
| Text / muted text | #1F2A33 / #5B6B75 |
| Primary (buttons, active tab, Info) | #1F6E9C |
| Sky / light sky (window drawing) | #8FD3F4 / #DFF3FC |
| Blind bottom bar accent | #F26D5B |
| Critical | #C8402B |
| Warning | #B45309 |
| Fault | #6D28D9 |
| OK | #2E7D5B |
| Buttons | 52 px tall, radius 14 px, 15 px semibold |
| Touch targets | ≥ 44 px |
| Screen titles | 22 px bold (Home headline 30 px) |

Window illustration: white frame (6 px), light sky fill, white cross panes, zebra blind stripes from the top (alternating #CFE0EA and translucent white, 10 px each) down to the blind position, coral bottom bar at the blind's edge.

App icon: `app-icon.svg` (blue "Bear at the Window": teddy bear behind a coral safety bar, half-lowered zebra blind).

## 7. Suggested build order

1. Project setup **(proposed: React Native with Expo**, for iOS + Android and push notifications; Flutter is the alternative).
2. Theme tokens and the reusable window illustration component.
3. All six screens with **mock data** (no hardware needed).
4. Local notifications for the four levels, including the critical full-screen alert and escalation timers.
5. Connection layer to the Pi (message format in §5) with a mock Pi server for testing.
6. Setup/pairing flow (§3.7).
7. Integration test with the real Pi: deployment-to-notification delay, each level delivered correctly, Wi-Fi outage → Fault alert.

## 8. Open questions

- App framework and Pi ↔ app protocol.
- Push notifications when the phone is away from home Wi-Fi (needs a relay; check against the privacy requirement).
- Heartbeat interval and escalation timings.
- How the live camera view is served locally.
