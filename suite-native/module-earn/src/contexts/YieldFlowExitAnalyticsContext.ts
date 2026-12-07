import { createContext } from 'react';

import { type YieldPositionFlowType } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type YieldFlowExitContext = {
    flowType: YieldPositionFlowType;
    networkSymbol?: NetworkSymbol;
    vaultId?: string;
    isCompleted: boolean;
};

export const YieldFlowExitAnalyticsContext = createContext<
    ((context: YieldFlowExitContext) => void) | null
>(null);
