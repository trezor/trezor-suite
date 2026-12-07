import { atom } from 'jotai';

import { type BalanceMovementEventPayload } from './BalanceMovementEvent';

export const selectedBalanceMovementAtom = atom<BalanceMovementEventPayload | null>(null);
