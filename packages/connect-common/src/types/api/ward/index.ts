import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';

import type { wardDeleteEntry } from './wardDeleteEntry';
import type { wardDisplayAddress } from './wardDisplayAddress';
import type { wardFlushQueue } from './wardFlushQueue';
import type { wardGetEntry } from './wardGetEntry';
import type { wardQueueDeleteEntry } from './wardQueueDeleteEntry';
import type { wardQueueGetEntry } from './wardQueueGetEntry';
import type { wardQueueSetEntry } from './wardQueueSetEntry';
import type { wardRelay } from './wardRelay';
import type { wardResetApp } from './wardResetApp';
import type { wardSetEntry } from './wardSetEntry';
import type { wardSetPointer } from './wardSetPointer';

// WARD entry operations. The queue has its own calls, as it has its own wire messages: a write
// that applies now and a write the device merely holds are different operations with different
// results, and one method returning either would put that distinction beyond the caller's reach.
export const TrezorConnectWard = Type.Object({
    wardGetEntry: Type.Unsafe<typeof wardGetEntry>(),
    wardSetEntry: Type.Unsafe<typeof wardSetEntry>(),
    wardSetPointer: Type.Unsafe<typeof wardSetPointer>(),
    wardQueueSetEntry: Type.Unsafe<typeof wardQueueSetEntry>(),
    wardQueueGetEntry: Type.Unsafe<typeof wardQueueGetEntry>(),
    wardQueueDeleteEntry: Type.Unsafe<typeof wardQueueDeleteEntry>(),
    wardFlushQueue: Type.Unsafe<typeof wardFlushQueue>(),
    wardResetApp: Type.Unsafe<typeof wardResetApp>(),
    wardRelay: Type.Unsafe<typeof wardRelay>(),
    wardDisplayAddress: Type.Unsafe<typeof wardDisplayAddress>(),
    wardDeleteEntry: Type.Unsafe<typeof wardDeleteEntry>(),
});
export type TrezorConnectWard = Static<typeof TrezorConnectWard>;
