import type { AppState, WindowState } from './types';

const MINUTE = 60_000;

function makeWindow(id: string, name: string, windowOpen: boolean): WindowState {
  return {
    id,
    name,
    windowOpen,
    blindPercent: 0,
    target: 0,
    lastMoveAt: 0,
    childZone: 'clear',
    path: 'clear',
    autoProtection: true,
    pausedUntil: null,
    sensors: { camera: 'ok', distance: 'ok', motor: 'ok', uart: 'ok' },
  };
}

/** Sample data shown when the app starts. Phone numbers are not real. */
export function createMockState(now: number): AppState {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayAt = (h: number, m: number) => new Date(yesterday).setHours(h, m, 0, 0);

  return {
    windows: [makeWindow('nursery', 'Nursery', true), makeWindow('living', 'Living room', false)],
    guardians: [
      { id: 'g1', name: 'Maria', role: 'Parent', phone: '555-0101', isMe: true },
      { id: 'g2', name: 'Daniel', role: 'Parent', phone: '555-0102' },
      { id: 'g3', name: 'Rosa', role: 'Grandparent', phone: '555-0103' },
    ],
    settings: {
      notifyWindowOpens: true,
      dailySummary: false,
      alertAgain: true,
      quietHours: true,
      quietStart: 22,
      quietEnd: 7,
    },
    nextId: 100,
    events: [
      {
        id: 'evt_5',
        level: 'warning',
        code: 'WINDOW_OPENED',
        windowId: 'nursery',
        time: now - 11 * MINUTE,
        title: 'Nursery window opened',
        detail: 'Blind is up and ready.',
        status: 'logged',
      },
      {
        id: 'evt_4',
        level: 'critical',
        code: 'CHILD_NEAR',
        windowId: 'nursery',
        time: yesterdayAt(16, 20),
        title: 'Child near Nursery window',
        detail: 'Blind closed and locked.',
        status: 'acknowledged',
        acknowledgedBy: 'Daniel',
        acknowledgedAt: yesterdayAt(16, 20) + 18_000,
        incident: {
          outcome: 'locked',
          loweredAt: yesterdayAt(16, 20) + 1_000,
          lockedAt: yesterdayAt(16, 20) + 6_000,
          obstructed: false,
        },
      },
      {
        id: 'evt_3',
        level: 'fault',
        code: 'MOTOR_FAULT',
        windowId: 'living',
        time: yesterdayAt(13, 5),
        title: 'Blind motor not responding',
        detail: 'Living room · fixed after 24 min.',
        status: 'fixed',
      },
      {
        id: 'evt_2',
        level: 'info',
        code: 'BLIND_RAISED',
        windowId: 'nursery',
        time: yesterdayAt(9, 12),
        title: 'Nursery blind raised',
        detail: 'Raised by Maria.',
        status: 'logged',
      },
      {
        id: 'evt_1',
        level: 'info',
        code: 'SELF_TEST_PASSED',
        windowId: null,
        time: yesterdayAt(6, 0),
        title: 'Self-test passed',
        detail: 'All sensors and motors OK.',
        status: 'logged',
      },
    ],
  };
}
