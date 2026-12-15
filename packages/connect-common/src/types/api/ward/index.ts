import type { wardDeleteEntry } from './wardDeleteEntry';
import type { wardDisplayAddress } from './wardDisplayAddress';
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
export type TrezorConnectWard = {
    wardGetEntry: typeof wardGetEntry;
    wardSetEntry: typeof wardSetEntry;
    wardSetPointer: typeof wardSetPointer;
    wardQueueSetEntry: typeof wardQueueSetEntry;
    wardQueueGetEntry: typeof wardQueueGetEntry;
    wardQueueDeleteEntry: typeof wardQueueDeleteEntry;
    wardFlushQueue: typeof wardFlushQueue;
    wardResetApp: typeof wardResetApp;
};

// The relay lends the device to wardd and hands it the WARD owner secret, derived from the
// wallet's Evolu node: Suite's alone, like the Evolu identity methods (TrezorConnectPrivileged).
// So is a method that takes a wardd session, which does the same for its own call.
export type TrezorConnectWardRelay = {
    wardRelaySync: typeof wardRelaySync;
    wardRelayFlush: typeof wardRelayFlush;
    wardRelayCatchUp: typeof wardRelayCatchUp;
    wardRelayStatus: typeof wardRelayStatus;
    wardDisplayAddress: typeof wardDisplayAddress;
    wardDeleteEntry: typeof wardDeleteEntry;
};
