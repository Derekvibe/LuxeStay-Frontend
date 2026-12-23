'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useCurrentStay, useCurrentTable } from './queries';
import type { Booking, Reservation } from './types';

export type OrderTarget =
  | { kind: 'TABLE'; reservation: Reservation; label: string }
  | { kind: 'ROOM'; booking: Booking; label: string };

/**
 * Where a food order from this guest can go, for the location being viewed:
 * the lounge table they are seated at (dine-in, always open while seated),
 * and/or the room they are staying in (when room service is on).
 */
export function useOrderTargets(): OrderTarget[] {
  const { isAuthenticated } = useAuth();
  const { settings, branch } = useSettings();
  const { table } = useCurrentTable(isAuthenticated);
  const { stay } = useCurrentStay(isAuthenticated);
  const targets: OrderTarget[] = [];
  if (table && (!branch || table.branchId === branch.id)) {
    const where = table.tableLabel ? `table ${table.tableLabel}` : 'your table';
    targets.push({ kind: 'TABLE', reservation: table, label: `${where} · ${table.space?.name ?? 'Lounge'}` });
  }
  if (stay && settings.roomServiceEnabled && (!branch || !stay.branchId || stay.branchId === branch.id)) {
    targets.push({ kind: 'ROOM', booking: stay, label: `room ${stay.roomNumber ?? '—'}` });
  }
  return targets;
}
