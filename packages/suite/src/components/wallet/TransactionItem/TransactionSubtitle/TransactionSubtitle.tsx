import { AccountLabel } from '@suite/account';
import { Translation } from '@suite/intl';
import {
    type TransactionDisplay,
    selectAccounts,
    selectIsSuspiciousTransactionsBlurringEnabled,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { BlurWrapper, InfoSegments } from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { TransactionTimestamp } from '#src/components/wallet/TransactionTimestamp';
import { useSelector } from '#src/hooks/suite/useSelector';

import { findTransactionCounterpartyAccount } from './findTransactionCounterpartyAccount';

type TransactionSubtitleProps = {
    transaction: WalletAccountTransaction;
    display: TransactionDisplay;
    accountKey: AccountKey;
};

/** The line under the label of a transaction row: when, with whom and through what. */
export const TransactionSubtitle = ({
    transaction,
    display,
    accountKey,
}: TransactionSubtitleProps) => {
    const accounts = useSelector(selectAccounts);
    const isBlurringEnabled = useSelector(state =>
        selectIsSuspiciousTransactionsBlurringEnabled(state, transaction.symbol),
    );

    const counterparty = findTransactionCounterpartyAccount({
        transaction,
        kind: display.kind,
        accountKey,
        accounts,
    });

    // Each segment is decided here: InfoSegments puts a separator after every child it is given,
    // including a component that would render nothing.
    return (
        <BlurWrapper $isBlurred={display.isSuspicious && isBlurringEnabled}>
            <InfoSegments
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
                data-testid="@transaction-item/subtitle"
            >
                {!!transaction.blockTime && <TransactionTimestamp transaction={transaction} />}
                {counterparty !== undefined && (
                    <Translation
                        id={
                            counterparty.direction === 'to'
                                ? 'TR_TX_TO_ACCOUNT'
                                : 'TR_TX_FROM_ACCOUNT'
                        }
                        values={{
                            account: (
                                <AccountLabel
                                    account={counterparty.account}
                                    typographyStyle="body-sm"
                                    rowProps={{ display: 'inline-flex' }}
                                />
                            ),
                        }}
                    />
                )}
                {display.protocol !== undefined && (
                    <Translation id="TR_TX_VIA_PROTOCOL" values={{ protocol: display.protocol }} />
                )}
                {display.instantStakeType === 'stake' && (
                    <Translation id="TR_TX_STAKED_INSTANTLY" />
                )}
                {display.instantStakeType === 'unstake' && (
                    <Translation id="TR_TX_UNSTAKED_INSTANTLY" />
                )}
            </InfoSegments>
        </BlurWrapper>
    );
};
