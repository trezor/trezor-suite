import {
    selectIsStakingAccountActive,
    selectStakingAccountAmountOutsideBalance,
} from '@suite-common/earn-staking';
import {
    selectAccountTokens,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectEvmAccountMembers,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    areTokenFiatRatesLoading,
    getAccountFiatBalance,
    getFiatRateKey,
} from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { Row } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountItem } from './AccountItem/AccountItem';

type AccountSectionProps = {
    account: Account;
    tokens: TokenInfo[];
    selected: boolean;
};

export const AccountSection = ({ account, tokens, selected }: AccountSectionProps) => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const rates = useSelector(selectCurrentFiatRates);

    const hasStaking = useSelector(state => selectIsStakingAccountActive(state, account.key));

    const stakingBalance = useSelector(state =>
        selectStakingAccountAmountOutsideBalance(state, account.key),
    );

    const accountWithVisibleTokens = { ...account, tokens };
    const members = useSelector(state => selectEvmAccountMembers(state, account.key));
    const isFiatLoading = useSelector(state =>
        members.length > 0
            ? members.some(member => {
                  const rate = rates?.[getFiatRateKey(member.symbol, baseCurrencyCode)];

                  return (
                      (rate?.isLoading && rate.rate === undefined) ||
                      areTokenFiatRatesLoading(
                          {
                              ...member,
                              tokens: selectAccountTokens(state, member.key)?.shownWithBalance,
                          },
                          baseCurrencyCode,
                          rates ?? {},
                      )
                  );
              })
            : areTokenFiatRatesLoading(accountWithVisibleTokens, baseCurrencyCode, rates ?? {}),
    );
    const fiatBalance =
        members.length > 0
            ? undefined
            : getAccountFiatBalance({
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
                dataTestKey={`@account-menu/${account.symbol}/${account.accountType}/${account.index}`}
                isFiatLoading={isFiatLoading}
            />
        </Row>
    );
};
