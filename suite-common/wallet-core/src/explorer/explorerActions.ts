import { createAction } from '@reduxjs/toolkit';

import { type Explorer } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const EXPLORER_MODULE_PREFIX = '@common/wallet-core/explorer';

const setExplorer = createAction(
    `${EXPLORER_MODULE_PREFIX}/setExplorer`,
    (payload: { symbol: NetworkSymbol; explorer?: Explorer }) => ({
        payload,
    }),
);

export const explorerActions = {
    setExplorer,
};
