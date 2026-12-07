import { useSelector } from 'react-redux';

import { AssetFiatValue, AssetItemBalanceLayout } from '@suite/assets';
import {
    type StakingRootState,
    selectStakingAccountAmountOutsideBalance,
} from '@suite-common/earn-staking';
import { selectBaseCurrency, selectCurrentFiatRates } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { BASE_CURRENCY_ZERO, getAccountFiatBalance } from '@suite-common/wallet-utils';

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

    const fiatAmount = getAccountFiatBalance({
        account,
        baseCurrencyCode,
        rates,
        shouldIncludeTokens: true,
        stakingBalance,
    });

    return (
        <AssetItemBalanceLayout
            primaryContent={<AssetFiatValue amount={fiatAmount ?? BASE_CURRENCY_ZERO} />}
        />
    );
};
