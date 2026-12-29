import type {
  AppState,
  Guardian,
  GuardianEvent,
  Incident,
  Settings,
  WindowState,
} from '../data/types';

/**
 * Stands in for the Raspberry Pi. The real app will send these actions as
 * commands and receive the resulting events and status from the Pi instead.
 */
export type Action =
  | { type: 'TICK'; now: number }
  | { type: 'LOWER'; windowId: string; now: number }
  | { type: 'RAISE'; windowId: string; now: number }
  | { type: 'EMERGENCY_RELEASE'; windowId: string; now: number }
  | { type: 'SET_AUTO'; windowId: string; on: boolean; now: number }
  | { type: 'PAUSE'; windowId: string; minutes: number; now: number }
  | { type: 'RESUME'; windowId: string; now: number }
  | { type: 'ACK'; eventId: string; now: number }
  | { type: 'SET_SETTINGS'; patch: Partial<Settings> }
  | { type: 'ADD_GUARDIAN'; guardian: Omit<Guardian, 'id'> }
  | { type: 'REMOVE_GUARDIAN'; id: string }
  | { type: 'SIMULATE_CHILD'; windowId: string; obstructed: boolean; now: number }
  | { type: 'SIMULATE_MOTOR_FAULT'; windowId: string; now: number }
  | { type: 'FIX_MOTOR_FAULT'; windowId: string; now: number };

export const REPEAT_MS = 30_000;
export const ALERT_AGAIN_MS = 60_000;
/** Full travel time of the pretend blind. */
const TRAVEL_MS = 5_000;
const OBSTRUCTION_PERCENT = 40;
/** The pretend child leaves this long after someone responds. */
const CHILD_LEAVES_MS = 8_000;

const patchWindow = (state: AppState, id: string, patch: Partial<WindowState>): AppState => ({
  ...state,
  windows: state.windows.map((w) => (w.id === id ? { ...w, ...patch } : w)),
});

const patchEvent = (state: AppState, id: string, patch: Partial<GuardianEvent>): AppState => ({
  ...state,
  events: state.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
});

const addEvent = (state: AppState, event: Omit<GuardianEvent, 'id'>): AppState => ({
  ...state,
  nextId: state.nextId + 1,
  events: [{ ...event, id: `evt_${state.nextId}` }, ...state.events],
});

const myName = (state: AppState) => state.guardians.find((g) => g.isMe)?.name ?? 'You';

/** The newest incident for a window whose blind has not settled yet, or that is still open. */
const activeIncident = (state: AppState, windowId: string) =>
  state.events.find(
    (e) =>
      e.windowId === windowId &&
      e.incident &&
      (e.status === 'open' ||
        e.incident.clearsAt !== undefined ||
        e.incident.outcome === 'lowering'),
  );

export const isPaused = (w: WindowState) => w.pausedUntil !== null;

/** Why the blind may not be raised or protection reduced, or null if it may. */
export const raiseBlockedReason = (w: WindowState): string | null => {
  if (w.childZone === 'detected') return 'A child is near this window, so Raise is locked.';
  if (w.sensors.motor === 'fault') return 'The blind motor is not responding.';
  return null;
};

export const lowerBlockedReason = (w: WindowState): string | null =>
  w.sensors.motor === 'fault' ? 'The blind motor is not responding.' : null;

function patchIncident(state: AppState, event: GuardianEvent, patch: Partial<Incident>): AppState {
  return patchEvent(state, event.id, { incident: { ...event.incident!, ...patch } });
}

function tickWindow(state: AppState, id: string, now: number): AppState {
  let next = state;
  let w = next.windows.find((x) => x.id === id)!;
  let event = activeIncident(next, id);

  // The pretend child has walked away.
  if (event?.incident?.clearsAt !== undefined && now >= event.incident.clearsAt) {
    next = patchWindow(next, id, { childZone: 'clear', path: 'clear', lastMoveAt: now });
    next = patchIncident(next, event, {
      clearsAt: undefined,
      obstructed: false,
      outcome: event.incident.outcome === 'blocked' ? 'lowering' : event.incident.outcome,
    });
    w = next.windows.find((x) => x.id === id)!;
    event = activeIncident(next, id);
  }

  if (w.pausedUntil !== null && now >= w.pausedUntil) {
    next = patchWindow(next, id, { pausedUntil: null });
    next = addEvent(next, {
      level: 'info',
      code: 'PROTECTION_RESUMED',
      windowId: id,
      time: now,
      title: `${w.name} protection resumed`,
      detail: 'The 15-minute pause ended.',
      status: 'logged',
    });
  }

  if (w.blindPercent !== w.target && w.path === 'clear') {
    const step = ((now - w.lastMoveAt) / TRAVEL_MS) * 100;
    if (step > 0) {
      const lowering = w.target > w.blindPercent;
      let percent = lowering
        ? Math.min(w.target, w.blindPercent + step)
        : Math.max(w.target, w.blindPercent - step);

      if (lowering && event?.incident?.obstructed && percent >= OBSTRUCTION_PERCENT) {
        percent = Math.max(w.blindPercent, OBSTRUCTION_PERCENT);
        next = patchWindow(next, id, { blindPercent: percent, path: 'blocked', lastMoveAt: now });
        next = patchIncident(next, event, { outcome: 'blocked' });
        return addEvent(next, {
          level: 'critical',
          code: 'BLIND_BLOCKED',
          windowId: id,
          time: now,
          title: `${w.name} blind is blocked`,
          detail: `Stopped at ${Math.round(percent)}%. Something is in the way.`,
          status: 'logged',
        });
      }

      next = patchWindow(next, id, { blindPercent: percent, lastMoveAt: now });
      if (percent === 100 && event?.incident?.outcome === 'lowering') {
        next = patchIncident(next, event, { outcome: 'locked', loweredAt: now, lockedAt: now });
        next = addEvent(next, {
          level: 'critical',
          code: 'BLIND_LOCKED',
          windowId: id,
          time: now,
          title: 'Blind closed and locked',
          detail: `${w.name} · position confirmed.`,
          status: 'logged',
        });
      }
    }
  }
  return next;
}

function tick(state: AppState, now: number): AppState {
  let next = state;
  for (const w of state.windows) next = tickWindow(next, w.id, now);
  if (next.settings.alertAgain) {
    for (const e of next.events) {
      if (e.status === 'open' && e.incident && !e.incident.escalatedAt && now - e.time >= ALERT_AGAIN_MS) {
        next = patchIncident(next, e, { escalatedAt: now });
      }
    }
  }
  return next; // Same object when nothing changed, so React skips the render.
}

export function reducer(state: AppState, action: Action): AppState {
  if (action.type === 'TICK') return tick(state, action.now);

  switch (action.type) {
    case 'ACK': {
      const event = state.events.find((e) => e.id === action.eventId);
      if (!event || event.status !== 'open') return state;
      return patchEvent(state, event.id, {
        status: 'acknowledged',
        acknowledgedBy: myName(state),
        acknowledgedAt: action.now,
        incident: event.incident && { ...event.incident, clearsAt: action.now + CHILD_LEAVES_MS },
      });
    }
    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'ADD_GUARDIAN':
      return {
        ...state,
        nextId: state.nextId + 1,
        guardians: [...state.guardians, { ...action.guardian, id: `g${state.nextId}` }],
      };
    case 'REMOVE_GUARDIAN':
      return { ...state, guardians: state.guardians.filter((g) => g.id !== action.id || g.isMe) };
  }

  const w = state.windows.find((x) => x.id === action.windowId);
  if (!w) return state;
  const { now } = action;

  switch (action.type) {
    case 'LOWER': {
      if (lowerBlockedReason(w) || w.target === 100) return state;
      let next = patchWindow(state, w.id, { target: 100, lastMoveAt: now });
      const event = activeIncident(next, w.id);
      if (event) next = patchIncident(next, event, { outcome: 'lowering', reason: undefined });
      return addEvent(next, {
        level: 'info',
        code: 'BLIND_LOWERED',
        windowId: w.id,
        time: now,
        title: `${w.name} blind lowered`,
        detail: `Lowered by ${myName(state)}.`,
        status: 'logged',
      });
    }
    case 'RAISE': {
      if (raiseBlockedReason(w) || w.target === 0) return state;
      let next = patchWindow(state, w.id, { target: 0, lastMoveAt: now });
      const event = activeIncident(next, w.id);
      if (event) {
        next = patchIncident(next, event, { outcome: 'not_lowered', reason: 'Raised by a guardian' });
      }
      return addEvent(next, {
        level: 'info',
        code: 'BLIND_RAISED',
        windowId: w.id,
        time: now,
        title: `${w.name} blind raised`,
        detail: `Raised by ${myName(state)}.`,
        status: 'logged',
      });
    }
    case 'EMERGENCY_RELEASE': {
      let next = patchWindow(state, w.id, {
        target: 0,
        path: 'clear',
        lastMoveAt: now,
        // Stops the blind from closing again straight away.
        autoProtection: false,
        pausedUntil: null,
      });
      const event = activeIncident(next, w.id);
      if (event) next = patchIncident(next, event, { outcome: 'released', obstructed: false });
      return addEvent(next, {
        level: 'warning',
        code: 'EMERGENCY_RELEASE',
        windowId: w.id,
        time: now,
        title: `Emergency release · ${w.name}`,
        detail: `Released by ${myName(state)}. Automatic protection is off.`,
        status: 'logged',
      });
    }
    case 'SET_AUTO': {
      if (action.on === w.autoProtection) return state;
      if (!action.on && w.childZone === 'detected') return state;
      return addEvent(
        patchWindow(state, w.id, { autoProtection: action.on, pausedUntil: null }),
        {
          level: action.on ? 'info' : 'warning',
          code: action.on ? 'PROTECTION_RESUMED' : 'PROTECTION_PAUSED',
          windowId: w.id,
          time: now,
          title: `${w.name} protection turned ${action.on ? 'on' : 'off'}`,
          detail: `Changed by ${myName(state)}.`,
          status: 'logged',
        },
      );
    }
    case 'PAUSE': {
      if (!w.autoProtection || isPaused(w) || w.childZone === 'detected') return state;
      return addEvent(patchWindow(state, w.id, { pausedUntil: now + action.minutes * 60_000 }), {
        level: 'warning',
        code: 'PROTECTION_PAUSED',
        windowId: w.id,
        time: now,
        title: `${w.name} protection paused`,
        detail: `Paused by ${myName(state)} for ${action.minutes} min.`,
        status: 'logged',
      });
    }
    case 'RESUME': {
      if (!isPaused(w)) return state;
      return addEvent(patchWindow(state, w.id, { pausedUntil: null }), {
        level: 'info',
        code: 'PROTECTION_RESUMED',
        windowId: w.id,
        time: now,
        title: `${w.name} protection resumed`,
        detail: `Resumed by ${myName(state)}.`,
        status: 'logged',
      });
    }
    case 'SIMULATE_CHILD': {
      if (activeIncident(state, w.id)) return state;
      const reason =
        w.sensors.motor === 'fault'
          ? 'The motor is not responding'
          : !w.autoProtection
            ? 'Automatic protection is off'
            : isPaused(w)
              ? 'Protection is paused'
              : undefined;
      const alreadyDown = w.blindPercent === 100 && w.target === 100;
      const incident: Incident = alreadyDown
        ? { outcome: 'locked', loweredAt: now, lockedAt: now, obstructed: false }
        : { outcome: reason ? 'not_lowered' : 'lowering', reason, obstructed: action.obstructed };
      const next = patchWindow(state, w.id, {
        childZone: 'detected',
        ...(reason || alreadyDown ? {} : { target: 100, lastMoveAt: now }),
      });
      return addEvent(next, {
        level: 'critical',
        code: 'CHILD_NEAR',
        windowId: w.id,
        time: now,
        title: `Child near ${w.name} window`,
        detail: 'Camera and distance sensor agree.',
        status: 'open',
        incident,
      });
    }
    case 'SIMULATE_MOTOR_FAULT': {
      if (w.sensors.motor === 'fault') return state;
      let next = patchWindow(state, w.id, {
        sensors: { ...w.sensors, motor: 'fault' },
        target: w.blindPercent,
      });
      const event = activeIncident(next, w.id);
      if (event && event.incident!.outcome !== 'locked') {
        next = patchIncident(next, event, {
          outcome: 'not_lowered',
          reason: 'The motor is not responding',
        });
      }
      return addEvent(next, {
        level: 'fault',
        code: 'MOTOR_FAULT',
        windowId: w.id,
        time: now,
        title: 'Blind motor not responding',
        detail: `${w.name} · the blind can't lower on its own.`,
        status: 'open',
      });
    }
    case 'FIX_MOTOR_FAULT': {
      const next = patchWindow(state, w.id, { sensors: { ...w.sensors, motor: 'ok' } });
      return {
        ...next,
        events: next.events.map((e) =>
          e.windowId === w.id && e.code === 'MOTOR_FAULT' && e.status === 'open'
            ? { ...e, status: 'fixed' as const, detail: `${w.name} · motor is working again.` }
            : e,
        ),
      };
    }
  }
}
