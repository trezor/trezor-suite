import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';

import type { wardRelay } from './wardRelay';

export const TrezorConnectWard = Type.Object({
    wardRelay: Type.Unsafe<typeof wardRelay>(),
});
export type TrezorConnectWard = Static<typeof TrezorConnectWard>;
