import { useState } from 'react';
import { useSelector } from 'react-redux';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import {
    type AccountsRootState,
    selectAccounts,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectHistoricFiatRates,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Column, Row, Text } from '@trezor/components';

import { FiatChangeAmount } from '#src/views/home/HomeBalance/FiatChangeAmount';
import { createTransactionAccountFinder } from '#src/views/wallet/transactions/TransactionList/createTransactionAccountFinder';
import { useAccountsTransactions } from '#src/views/wallet/transactions/TransactionList/useAccountsTransactions';

import { createFlowFiatLookup } from './monthlyFlowRates';
import {
    calculateMonthlyFlow,
    getMonthStart,
    isMonthLoaded,
    toMonthlyFlowEntry,
} from './monthlyFlowUtils';

type AccountMonthlyFlowProps = {
    accountKeys: readonly AccountKey[];
    /**
     * The page size of the activity list beside it. Asking for the same page means this line
     * loads nothing of its own: it counts what Suite already has.
     */
    perPage: number;
};

/**
 * What came into the account and what left it this calendar month, in the user's currency. Moves
 * between the user's own accounts are not spending, so they stay out.
 */
export const AccountMonthlyFlow = ({ accountKeys, perPage }: AccountMonthlyFlowProps) => {
    const accounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const historicRates = useSelector(selectHistoricFiatRates);
    const currentRates = useSelector(selectCurrentFiatRates);
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const [monthStart] = useState(() => getMonthStart(new Date()));
    const { transactions, isComplete } = useAccountsTransactions({
        accountKeys: [...accountKeys],
        page: 1,
        perPage,
        isAllRequested: false,
        order: 'time',
    });

    const findAccount = createTransactionAccountFinder(accounts);
    const entries = transactions.flatMap(transaction => {
        const account = findAccount(transaction);

        return account === undefined
            ? []
            : [toMonthlyFlowEntry({ transaction, account, accounts })];
    });
    const flow = calculateMonthlyFlow({
        entries,
        monthStart,
        getFiatValue: createFlowFiatLookup({ historicRates, currentRates, baseCurrencyCode }),
    });

    if (flow.transactionCount === 0) {
        return null;
    }

    const isWholeMonth = isMonthLoaded({
        blockTimes: transactions.map(({ blockTime }) => blockTime),
        isComplete,
        monthStart,
    });

    return (
        <Column gap={4} alignItems="flex-start" data-testid="@north-star/account-page/month">
            <Row gap={24} flexWrap="wrap">
                <Text typographyStyle="body-md-strong">
                    <Translation id="TR_NS_THIS_MONTH" />
                </Text>
                <Row gap={8}>
                    <Text typographyStyle="body-md" color="contentSecondary">
                        <Translation id="TR_NS_MONTH_IN" />
                    </Text>
                    <HiddenPlaceholder>
                        <FiatChangeAmount
                            change={flow.fiatIn}
                            data-testid="@north-star/account-page/month/in"
                        />
                    </HiddenPlaceholder>
                </Row>
                <Row gap={8}>
                    <Text typographyStyle="body-md" color="contentSecondary">
                        <Translation id="TR_NS_MONTH_OUT" />
                    </Text>
                    <HiddenPlaceholder>
                        <FiatChangeAmount
                            change={flow.fiatOut.negated()}
                            data-testid="@north-star/account-page/month/out"
                        />
                    </HiddenPlaceholder>
                </Row>
            </Row>
            <Text typographyStyle="body-xs" color="contentTertiary">
                {!isWholeMonth && (
                    <>
                        <Translation id="TR_NS_MONTH_PARTIAL" />{' '}
                    </>
                )}
                <Translation id="TR_NS_MONTH_MOVES_EXCLUDED" />
                {flow.hasUnpricedAmounts && (
                    <>
                        {' '}
                        <Translation id="TR_NS_MONTH_UNPRICED" />
                    </>
                )}
            </Text>
        </Column>
    );
};
