import { shallowEqual, useSelector } from 'react-redux';

import { AssetFiatValue, AssetItemBalanceLayout } from '@suite/assets';
import {
    type AssetTableState,
    selectAccountFiatBalance,
    selectEvmAccountFiatBalance,
} from '@suite-common/assets';
import {
    type StakingRootState,
    selectStakingAccountAmountOutsideBalance,
} from '@suite-common/earn-staking';
import {
    isGroupableEvmAccount,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectIsEvmAccountEnabled,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getAccountFiatBalance } from '@suite-common/wallet-utils';

import { globalSendReceiveFiltersSelectors } from '#src/slices/wallet/globalSendReceiveFilters';

type GlobalReceiveAccountTotalAmountProps = {
    account: Account;
};

/** Everything the account holds, in fiat: the coin, its tokens and its stake. */
export const GlobalReceiveAccountTotalAmount = ({
    account,
}: GlobalReceiveAccountTotalAmountProps) => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const rates = useSelector(selectCurrentFiatRates);

    const stakingBalance = useSelector((state: StakingRootState) =>
        selectStakingAccountAmountOutsideBalance(state, account.key),
    );

    const networkSymbol = useSelector(globalSendReceiveFiltersSelectors.selectNetworkSymbol);
    const evmBalance = useSelector((state: AssetTableState) => {
        if (!selectIsEvmAccountEnabled(state) || !isGroupableEvmAccount(account)) {
            return undefined;
        }

        return networkSymbol === undefined
            ? selectEvmAccountFiatBalance(state, account.key)
            : { fiatValue: selectAccountFiatBalance(state, account.key), isApproximate: false };
    }, shallowEqual);
    const fiatAmount = evmBalance
        ? evmBalance.fiatValue
        : getAccountFiatBalance({
              account,
              baseCurrencyCode,
              rates,
              shouldIncludeTokens: true,
              stakingBalance,
          });

    return (
        <AssetItemBalanceLayout
            fiatContent={
                <>
                    {evmBalance?.isApproximate && '≈ '}
                    <AssetFiatValue amount={fiatAmount} />
                </>
            }
        />
    );
};
