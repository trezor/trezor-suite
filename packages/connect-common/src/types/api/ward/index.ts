import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';

import type { wardFlushQueue } from './wardFlushQueue';
import type { wardGetEntry } from './wardGetEntry';
import type { wardQueueDeleteEntry } from './wardQueueDeleteEntry';
import type { wardQueueGetEntry } from './wardQueueGetEntry';
import type { wardQueueSetEntry } from './wardQueueSetEntry';
import type { wardRelayCatchUp } from './wardRelayCatchUp';
import type { wardRelayFlush } from './wardRelayFlush';
import type { wardRelayStatus } from './wardRelayStatus';
import type { wardRelaySync } from './wardRelaySync';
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
    wardRelaySync: Type.Unsafe<typeof wardRelaySync>(),
    wardRelayFlush: Type.Unsafe<typeof wardRelayFlush>(),
    wardRelayCatchUp: Type.Unsafe<typeof wardRelayCatchUp>(),
    wardRelayStatus: Type.Unsafe<typeof wardRelayStatus>(),
});
export type TrezorConnectWard = Static<typeof TrezorConnectWard>;
