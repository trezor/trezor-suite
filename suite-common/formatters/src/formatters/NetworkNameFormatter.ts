import { getNetwork } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { makeFormatter } from '../makeFormatter';

export const NetworkNameFormatter = makeFormatter<NetworkSymbol, string>(
    value => getNetwork(value).name,
    'NetworkNameFormatter',
);
