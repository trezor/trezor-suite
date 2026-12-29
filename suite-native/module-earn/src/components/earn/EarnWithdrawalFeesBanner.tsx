import { useSelector } from 'react-redux';

import {
    type StakingRootState,
    formatStakingAmount,
    selectStakeableStakingProductDescriptorBySymbol,
} from '@suite-common/earn-staking';
import { useFormatters } from '@suite-common/formatters';
import { getNetwork } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { BannerInline } from '@suite-native/atoms';
import { useField } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

type EarnWithdrawalFeesBannerProps = {
    accountKey: AccountKey;
    symbol: NetworkSymbol;
    isMaxSelected: boolean;
};

export const EarnWithdrawalFeesBanner = ({
    accountKey,
    symbol,
    isMaxSelected,
}: EarnWithdrawalFeesBannerProps) => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const { value: amountValue, hasError } = useField({ name: 'amount' });
    const { CryptoAmountFormatter } = useFormatters();

    const limits = useSelector(
        (state: StakingRootState) =>
            selectStakeableStakingProductDescriptorBySymbol(state, symbol)?.limits ?? null,
    );

    if (!limits || !account || hasError || !amountValue) return null;

    const { displaySymbol } = getNetwork(symbol);
    const formattedBalance = formatNetworkAmount(account.availableBalance, symbol);
    const withdrawalReserve = formatStakingAmount({
        amount: limits.minWithdrawalAmount,
        networkSymbol: symbol,
    });

    const isBelowWithdrawalReserve = new BigNumber(formattedBalance)
        .minus(amountValue)
        .lt(withdrawalReserve);

    if (!isBelowWithdrawalReserve && !isMaxSelected) return null;

    return (
        <BannerInline
            intent={isBelowWithdrawalReserve ? 'warning' : 'info'}
            title={
                <Translation
                    id={
                        isBelowWithdrawalReserve
                            ? 'earn.stakingFormScreen.withdrawalFeesRecommendation'
                            : 'earn.stakingFormScreen.withdrawalFeesBanner'
                    }
                    values={{
                        amount: CryptoAmountFormatter.format(withdrawalReserve, {
                            symbol,
                            isBalance: true,
                            withSymbol: false,
                        }),
                        displaySymbol,
                    }}
                />
            }
        />
    );
};
