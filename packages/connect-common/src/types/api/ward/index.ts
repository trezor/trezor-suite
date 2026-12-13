import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';

import type { wardRelayCatchUp } from './wardRelayCatchUp';
import type { wardRelayFlush } from './wardRelayFlush';
import type { wardRelayStatus } from './wardRelayStatus';
import type { wardRelaySync } from './wardRelaySync';

export const TrezorConnectWard = Type.Object({
    wardRelaySync: Type.Unsafe<typeof wardRelaySync>(),
    wardRelayFlush: Type.Unsafe<typeof wardRelayFlush>(),
    wardRelayCatchUp: Type.Unsafe<typeof wardRelayCatchUp>(),
    wardRelayStatus: Type.Unsafe<typeof wardRelayStatus>(),
});
export type TrezorConnectWard = Static<typeof TrezorConnectWard>;
