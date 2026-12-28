import { FormattedNumber } from 'react-intl';

import { FormattedCryptoAmount } from '@suite/amount';
import { FeeRate } from '@suite/fees';
import { Translation } from '@suite/intl';
import { type Network } from '@suite-common/wallet-config';
import { type TransactionDisplay } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { formatNetworkAmount, getFeeRate, isTxFeePaid } from '@suite-common/wallet-utils';
import { Column } from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { FormattedDateWithBullet } from '#src/components/suite/FormattedDateWithBullet';
import { IODetails } from '#src/components/suite/modals/ReduxModal/UserContextModal/TxDetailModal/Detail/AdvancedTxDetails/IODetails/IODetails';

import { DetailRow } from './DetailRow';
import { TransactionPartyValue } from './TransactionPartyValue';
import { getTransactionParties } from './transactionPanelUtils';

type TransactionOverviewProps = {
    transaction: WalletAccountTransaction;
    display: TransactionDisplay;
    account: Account;
    network: Network;
};

/** The rows everyone can read. Only those that apply to the transaction are shown. */
export const TransactionOverview = ({
    transaction,
    display,
    account,
    network,
}: TransactionOverviewProps) => {
    const isBitcoinLike = network.networkType === 'bitcoin';
    const parties = getTransactionParties({
        transaction,
        accountAddress: isBitcoinLike ? undefined : account.descriptor,
    });
    const hasParties = display.kind !== 'coinjoin' && !display.isSuspicious;
    // Suite decides who paid from the inputs; a sent transaction always cost its sender a fee.
    const isFeePaidByAccount =
        isTxFeePaid(transaction) ||
        ((transaction.type === 'sent' || transaction.type === 'self') && transaction.fee !== '0');
    const memo = transaction.solanaSpecific?.memo ?? transaction.stellarSpecific?.memo;
    const destinationTag = transaction.rippleSpecific?.destinationTag;
    const blockHeight =
        !display.isPending && transaction.blockHeight !== undefined && transaction.blockHeight > 0
            ? transaction.blockHeight
            : undefined;

    return (
        <Column gap={12} alignItems="stretch" data-testid="@north-star/transaction/overview">
            {hasParties && (
                <>
                    <DetailRow
                        label={<Translation id="TR_NS_TX_FROM" />}
                        copyValue={parties.from.isOwn ? undefined : parties.from.address}
                    >
                        <TransactionPartyValue
                            party={parties.from}
                            accountKey={account.key}
                            isOwnAddressShown={!isBitcoinLike}
                        />
                    </DetailRow>
                    <DetailRow
                        label={<Translation id="TR_NS_TX_TO" />}
                        copyValue={parties.to.isOwn ? undefined : parties.to.address}
                    >
                        <TransactionPartyValue
                            party={parties.to}
                            accountKey={account.key}
                            isOwnAddressShown={!isBitcoinLike}
                        />
                    </DetailRow>
                </>
            )}
            {display.protocol !== undefined && (
                <DetailRow label={<Translation id="TR_NS_TX_WITH" />}>{display.protocol}</DetailRow>
            )}
            {memo !== undefined && memo !== '' && (
                <DetailRow label={<Translation id="TR_NS_TX_MEMO" />}>{memo}</DetailRow>
            )}
            {destinationTag !== undefined && (
                <DetailRow label={<Translation id="TR_NS_TX_DESTINATION_TAG" />}>
                    {destinationTag}
                </DetailRow>
            )}
            {isFeePaidByAccount && (
                <DetailRow label={<Translation id="TR_NS_TX_FEE" />}>
                    <FormattedCryptoAmount
                        value={formatNetworkAmount(transaction.fee, transaction.symbol)}
                        networkSymbol={transaction.symbol}
                    />
                </DetailRow>
            )}
            {!isFeePaidByAccount && transaction.type === 'recv' && (
                <DetailRow label={<Translation id="TR_NS_TX_FEE" />}>
                    <Translation id="TR_NS_TX_PAID_BY_SENDER" />
                </DetailRow>
            )}
            {isBitcoinLike && (
                <DetailRow label={<Translation id="TR_NS_TX_FEE_RATE" />}>
                    <FeeRate
                        feeRate={
                            transaction.feeRate ? transaction.feeRate : getFeeRate(transaction)
                        }
                        networkType="bitcoin"
                    />
                </DetailRow>
            )}
            <DetailRow label={<Translation id="TR_NS_TX_NETWORK" />}>{network.name}</DetailRow>
            {blockHeight !== undefined && (
                <DetailRow label={<Translation id="TR_NS_TX_BLOCK" />}>
                    <FormattedNumber value={blockHeight} />
                </DetailRow>
            )}
            {transaction.blockTime !== undefined && transaction.blockTime > 0 && (
                <DetailRow
                    label={
                        <Translation
                            id={display.isPending ? 'TR_NS_TX_SENT_AT' : 'TR_NS_TX_MINED'}
                        />
                    }
                >
                    <FormattedDateWithBullet value={new Date(transaction.blockTime * 1000)} />
                </DetailRow>
            )}
            <DetailRow
                label={<Translation id="TR_NS_TX_ID" />}
                copyValue={transaction.txid}
                data-testid="@north-star/transaction/txid"
            >
                {transaction.txid}
            </DetailRow>
            {isBitcoinLike && <IODetails tx={transaction} />}
        </Column>
    );
};
