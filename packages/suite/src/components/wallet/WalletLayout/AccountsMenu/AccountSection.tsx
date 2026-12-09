import {
    selectIsStakingAccountActive,
    selectStakingAccountAmountOutsideBalance,
} from '@suite-common/earn-staking';
import { selectBaseCurrency, selectCurrentFiatRates } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { areTokenFiatRatesLoading, getAccountFiatBalance } from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { Row } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountItem } from './AccountItem/AccountItem';

type AccountSectionProps = {
    account: Account;
    tokens: TokenInfo[];
    selected: boolean;
    isHidden?: boolean;
};

export const AccountSection = ({
    account,
    tokens,
    selected,
    isHidden = false,
}: AccountSectionProps) => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const rates = useSelector(selectCurrentFiatRates);

    const hasStaking = useSelector(state => selectIsStakingAccountActive(state, account.key));

    const stakingBalance = useSelector(state =>
        selectStakingAccountAmountOutsideBalance(state, account.key),
    );

    const accountWithVisibleTokens = { ...account, tokens };
    const fiatBalance = getAccountFiatBalance({
        account: accountWithVisibleTokens,
        stakingBalance,
        baseCurrencyCode,
        rates,
    });

    return (
        <Row>
            <AccountItem
                account={account}
                isSelected={selected}
                customFiatValue={fiatBalance ?? undefined}
                tokenCount={tokens.length}
                hasStaking={hasStaking}
                isHidden={isHidden}
                dataTestKey={`@account-menu/${account.symbol}/${account.accountType}/${account.index}`}
                isFiatLoading={areTokenFiatRatesLoading(
                    accountWithVisibleTokens,
                    baseCurrencyCode,
                    rates ?? {},
                )}
            />
        </Row>
    );
};
