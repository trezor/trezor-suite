import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkType } from '@suite-common/wallet-config';
import {
    getWrappedNativeAddress,
    isNativeTokenWrappable,
    isWrappedNativeToken,
} from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type WrappedNativeFlowType } from '../yieldTypes';

type WrappedNativeTokenEntry = {
    isDisabled: boolean;
    isDisplayed: boolean;
};

type GetWrappedNativeTokenEntriesParams = {
    /** Wrap is a debug-only action; Unwrap is offered to everyone. */
    isDebugModeActive: boolean;
    isPortfolioTrackerDevice: boolean;
    isUnwrapDisabled: boolean;
    isWrapDisabled: boolean;
    networkType: NetworkType;
    symbol: NetworkSymbol;
    tokenContract?: TokenAddress;
};

/** Where Wrap and Unwrap are offered: Wrap on the coin, Unwrap on its wrapped token. */
export const getWrappedNativeTokenEntries = ({
    isDebugModeActive,
    isPortfolioTrackerDevice,
    isUnwrapDisabled,
    isWrapDisabled,
    networkType,
    symbol,
    tokenContract,
}: GetWrappedNativeTokenEntriesParams): Record<WrappedNativeFlowType, WrappedNativeTokenEntry> => {
    const isWrappableCoinAccount =
        !isPortfolioTrackerDevice && networkType === 'ethereum' && isNativeTokenWrappable(symbol);

    return {
        wrap: {
            isDisabled: isWrapDisabled,
            isDisplayed:
                isDebugModeActive &&
                isWrappableCoinAccount &&
                !tokenContract &&
                !!getWrappedNativeAddress(symbol),
        },
        unwrap: {
            isDisabled: isUnwrapDisabled,
            isDisplayed: isWrappableCoinAccount && isWrappedNativeToken(symbol, tokenContract),
        },
    };
};
