export type Level = 'critical' | 'warning' | 'fault' | 'info';

export type EventCode =
  | 'CHILD_NEAR'
  | 'BLIND_LOWERED'
  | 'BLIND_LOCKED'
  | 'BLIND_BLOCKED'
  | 'WINDOW_OPENED'
  | 'PROTECTION_PAUSED'
  | 'SENSOR_FAULT'
  | 'MOTOR_FAULT'
  | 'UART_FAULT'
  | 'BLIND_RAISED'
  | 'SELF_TEST_PASSED'
  | 'DAILY_SUMMARY'
  // Not in the handoff yet, but the screens need them:
  | 'EMERGENCY_RELEASE'
  | 'PROTECTION_RESUMED';

export type SensorName = 'camera' | 'distance' | 'motor' | 'uart';
export type Health = 'ok' | 'fault';

export interface WindowState {
  id: string;
  name: string;
  windowOpen: boolean;
  /** 0 = fully up, 100 = fully down. */
  blindPercent: number;
  /** Where the blind is heading. Equal to blindPercent when it is still. */
  target: number;
  lastMoveAt: number;
  childZone: 'clear' | 'detected';
  path: 'clear' | 'blocked';
  autoProtection: boolean;
  pausedUntil: number | null;
  sensors: Record<SensorName, Health>;
}

export type BlindOutcome = 'lowering' | 'blocked' | 'locked' | 'not_lowered' | 'released';

/** Progress of a critical "child near window" alert. */
export interface Incident {
  outcome: BlindOutcome;
  /** Why the blind did not lower, when outcome is not_lowered. */
  reason?: string;
  loweredAt?: number;
  lockedAt?: number;
  /** When all guardians were alerted a second time. */
  escalatedAt?: number;
  /** Mock only: when the pretend child leaves the zone. */
  clearsAt?: number;
  /** Mock only: something is in the blind's way. */
  obstructed: boolean;
}

export interface GuardianEvent {
  id: string;
  level: Level;
  code: EventCode;
  windowId: string | null;
  time: number;
  title: string;
  detail: string;
  status: 'logged' | 'open' | 'acknowledged' | 'fixed';
  acknowledgedBy?: string;
  acknowledgedAt?: number;
  incident?: Incident;
}

export interface Guardian {
  id: string;
  name: string;
  role: string;
  phone: string;
  isMe?: boolean;
}

export interface Settings {
  notifyWindowOpens: boolean;
  dailySummary: boolean;
  alertAgain: boolean;
  quietHours: boolean;
  quietStart: number;
  quietEnd: number;
}

export interface AppState {
  windows: WindowState[];
  events: GuardianEvent[];
  guardians: Guardian[];
  settings: Settings;
  nextId: number;
}
