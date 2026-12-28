import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type FiatRatesRootState,
    type WalletSettingsRootState,
    selectBaseCurrency,
    selectFiatRatesByFiatRateKey,
} from '@suite-common/wallet-core';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { BalanceSummary } from '../common/BalanceSummary';

type AssetPriceProps = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

type AssetPriceState = FiatRatesRootState & WalletSettingsRootState;

/** What one unit costs now, and how that moved over 7 days. Nothing without a rate. */
export const AssetPrice = ({ networkSymbol, contractAddress }: AssetPriceProps) => {
    const baseCurrency = useSelector((state: AssetPriceState) => selectBaseCurrency(state));
    const fiatRateKey = getFiatRateKey(networkSymbol, baseCurrency, contractAddress);
    const rate = useSelector(
        (state: AssetPriceState) => selectFiatRatesByFiatRateKey(state, fiatRateKey)?.rate,
    );
    const weekAgoRate = useSelector(
        (state: AssetPriceState) =>
            selectFiatRatesByFiatRateKey(state, fiatRateKey, 'lastWeek')?.rate,
    );

    if (rate === undefined) {
        return null;
    }

    const price = new BigNumber(rate);
    const change = weekAgoRate ? price.minus(weekAgoRate) : undefined;

    return (
        <BalanceSummary
            label={<Translation id="TR_NS_PRICE" />}
            fiatValue={price}
            weekChange={change}
            weekChangePercent={
                change === undefined || !weekAgoRate ? undefined : change.div(weekAgoRate)
            }
            isExact
            data-testid="@north-star/asset-page/price"
        />
    );
};
