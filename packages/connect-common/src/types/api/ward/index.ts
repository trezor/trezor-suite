import type { wardRelayCatchUp } from './wardRelayCatchUp';
import type { wardRelayFlush } from './wardRelayFlush';
import type { wardRelayStatus } from './wardRelayStatus';
import type { wardRelaySync } from './wardRelaySync';

// The relay lends the device to wardd and hands it the WARD owner secret, derived from the
// wallet's Evolu node: Suite's alone, like the Evolu identity methods (TrezorConnectPrivileged).
export type TrezorConnectWardRelay = {
    wardRelaySync: typeof wardRelaySync;
    wardRelayFlush: typeof wardRelayFlush;
    wardRelayCatchUp: typeof wardRelayCatchUp;
    wardRelayStatus: typeof wardRelayStatus;
};
