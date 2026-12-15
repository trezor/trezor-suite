import { FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { Link } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { TransactionIconCircle } from '#src/components/wallet/TransactionIconCircle/TransactionIconCircle';
import { TransactionTimestamp } from '#src/components/wallet/TransactionTimestamp';

import { TransactionLayout } from './TransactionLayout';
import { TransactionTargetLayout } from './TransactionTargetLayout';

type CoinjoinBatchItemProps = {
    transactions: WalletAccountTransaction[];
    isPending: boolean;
    onTransactionDetailOpen?: (transaction: WalletAccountTransaction) => void;
};

export const CoinjoinBatchItem = ({
    transactions,
    isPending,
    onTransactionDetailOpen,
}: CoinjoinBatchItemProps) => {
    const { dispatch } = useServices(injectDispatch);

    return (
        <TransactionLayout
            subtitle={
                transactions[0] ? <TransactionTimestamp transaction={transactions[0]} /> : null
            }
            heading={<Translation id="TR_COINJOIN_TRANSACTION_BATCH" />}
            icon={
                <TransactionIconCircle
                    icon="shuffle"
                    intent="neutral"
                    isPending={isPending}
                    badgeAsset={
                        transactions[0] ? { networkSymbol: transactions[0].symbol } : undefined
                    }
                />
            }
        >
            {transactions.map(transaction => {
                const transactionAmount = new BigNumber(transaction.amount);

                const openTransactionDetail = () => {
                    onTransactionDetailOpen?.(transaction);
                    dispatch(
                        openModal({
                            type: 'transaction-detail',
                            txid: transaction.txid,
                            descriptor: transaction.descriptor,
                            symbol: transaction.symbol,
                            deviceState: transaction.deviceState,
                            flow: 'detail',
                        }),
                    );
                };

                return (
                    <TransactionTargetLayout
                        key={transaction.txid}
                        addressLabel={
                            <Link onClick={openTransactionDetail}>
                                <Translation
                                    id="TR_JOINT_TRANSACTION_TARGET"
                                    values={{
                                        in: transaction.details.vin.length,
                                        inMy: transaction.details.vin.filter(v => v.isAccountOwned)
                                            .length,
                                        out: transaction.details.vout.length,
                                        outMy: transaction.details.vout.filter(
                                            v => v.isAccountOwned,
                                        ).length,
                                    }}
                                />
                            </Link>
                        }
                        amount={
                            <FormattedCryptoAmount
                                value={formatNetworkAmount(
                                    transactionAmount.abs().toString(),
                                    transaction.symbol,
                                )}
                                networkSymbol={transaction.symbol}
                                signValue={transactionAmount}
                            />
                        }
                    />
                );
            })}
        </TransactionLayout>
    );
};
