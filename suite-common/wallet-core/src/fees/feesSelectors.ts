import { type LegacyNetworkSymbol } from '@suite-common/legacy-network-config';
import { type FeeInfo, type FeesState } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type FeesRootState = { wallet: { fees: FeesState } };

const createMemoizedSelector = createWeakMapSelector.withTypes<FeesRootState>();

// Base selector for fees state
export const selectFees = (state: FeesRootState) => state.wallet.fees;

/**
 * Returns raw feeInfo per network
 */
export const selectRawNetworkFeeInfo = createMemoizedSelector(
    [selectFees, (_state: FeesRootState, symbol?: NetworkSymbol) => symbol],
    (fees, symbol): FeeInfo | undefined =>
        symbol !== undefined ? fees[symbol as LegacyNetworkSymbol]?.data : undefined,
);
