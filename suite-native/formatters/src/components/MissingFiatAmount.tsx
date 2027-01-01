import { useSelector } from 'react-redux';

import { type TokenAddress } from '@suite-common/tokens';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectIsAssetFiatRateUnavailable,
} from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type NativeTypographyStyle } from '@trezor/theme';

import { EmptyAmountSkeleton } from './EmptyAmountSkeleton';
import { UnavailableAmountIcon } from './UnavailableAmountIcon';

type MissingFiatAmountProps = {
    symbol?: NetworkSymbol;
    tokenAddress?: TokenAddress;
    variant?: NativeTypographyStyle;
    testID?: string;
};

// Stands in for a fiat amount without a value: a warning when the rate fetch failed, otherwise
// a loading skeleton.
export const MissingFiatAmount = ({
    symbol,
    tokenAddress,
    variant,
    testID,
}: MissingFiatAmountProps) => {
    const isFiatRateUnavailable = useSelector(
        (state: FiatRatesRootState & WalletSettingsRootState) =>
            symbol !== undefined && selectIsAssetFiatRateUnavailable(state, symbol, tokenAddress),
    );

    return isFiatRateUnavailable ? (
        <UnavailableAmountIcon variant={variant} testID={testID} />
    ) : (
        <EmptyAmountSkeleton variant={variant} />
    );
};
