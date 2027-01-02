import { BaseCurrencyValue } from '@suite/amount';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import {
    selectBaseCurrency,
    selectHistoricFiatRates,
    selectHistoricFiatRatesByTimestamp,
} from '@suite-common/wallet-core';
import { type Timestamp } from '@suite-common/wallet-types';
import {
    convertAmountSubunitsToUnits,
    formatCardanoDeposit,
    formatCardanoWithdrawal,
    formatNetworkAmount,
    getCardanoStakingSignValue,
    getContractAddressForNetworkSymbol,
    getFiatRateKey,
    getTxOperation,
    isTxFeePaid,
    roundTimestampToNearestPastHour,
} from '@suite-common/wallet-utils';
import { Table } from '@trezor/components';
import { isStakeTypeTx } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

import { FormattedDate } from '#src/components/suite/FormattedDate';
import { AmountComponent } from '#src/components/wallet/AmountComponent';
import { useSelector } from '#src/hooks/suite/useSelector';

import { AmountRow } from './AmountRow';

type AmountDetailsProps = {
    tx: WalletAccountTransaction;
    isTestnet: boolean;
};

// TODO: Do not show FEE for sent but not mine transactions
export const AmountDetails = ({ tx, isTestnet }: AmountDetailsProps) => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const fiatRateKey = getFiatRateKey(tx.symbol, baseCurrencyCode);

    const historicRate = useSelector(state =>
        selectHistoricFiatRatesByTimestamp(state, fiatRateKey, tx.blockTime as Timestamp),
    );

    const historicFiatRates = useSelector(selectHistoricFiatRates);

    const fee = formatNetworkAmount(tx.fee, tx.symbol);
    const amount = new BigNumber(formatNetworkAmount(tx.amount, tx.symbol));
    const cardanoWithdrawal = formatCardanoWithdrawal(tx);
    const cardanoDeposit = formatCardanoDeposit(tx);

    const txSignature = tx.ethereumSpecific?.parsedData?.methodId;
    const isStakeType = isStakeTypeTx(txSignature) || tx?.solanaSpecific?.stakeOperation?.type; // ethereum or solana staking tx
    const isStakeTypeTxNoAmount = isStakeType && amount.eq(0);

    const getAmountSignValue = () => {
        const txOp = getTxOperation(tx.type, true);

        if (txOp) return txOp;

        if (amount.isZero()) {
            return undefined;
        }

        return amount.isNegative() ? 'negative' : 'positive';
    };

    return (
        <Table hasBorders={false} isRowHighlightedOnHover={false} typographyStyle="body-sm">
            {!isTestnet && (
                <Table.Header>
                    <Table.Row>
                        <Table.Cell colSpan={3} align="end">
                            {!!tx.blockTime && (
                                <FormattedDate value={new Date(tx.blockTime * 1000)} date />
                            )}
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Translation
                                id="TR_TODAY_DATE"
                                values={{
                                    date: (
                                        <BaseCurrencyValue amount="1" symbol={tx.symbol}>
                                            {({ timestamp }) =>
                                                timestamp ? (
                                                    <FormattedDate
                                                        value={timestamp}
                                                        date
                                                        year={undefined}
                                                    />
                                                ) : null
                                            }
                                        </BaseCurrencyValue>
                                    ),
                                }}
                            />
                        </Table.Cell>
                        <Table.Cell />
                    </Table.Row>
                </Table.Header>
            )}
            {/* AMOUNT */}
            <Table.Body>
                {!isStakeTypeTxNoAmount &&
                    tx.type !== 'self' &&
                    !amount.isZero() &&
                    (tx.targets.length || tx.type === 'joint') && (
                        <AmountRow
                            symbol={tx.symbol}
                            blockTime={tx.blockTime}
                            label={<Translation id="AMOUNT" />}
                            amount={amount.abs().toString()}
                            signValue={getAmountSignValue()}
                            historicRate={historicRate}
                            data-testid="@modal/tx-details/amount"
                        />
                    )}
                {tx.internalTransfers.map((transfer, i) => (
                    <AmountRow
                        key={i}
                        symbol={tx.symbol}
                        blockTime={tx.blockTime}
                        label={
                            i === 0 && (!tx.targets.length || isStakeTypeTxNoAmount) ? (
                                <Translation id="AMOUNT" />
                            ) : undefined
                        }
                        amount={formatNetworkAmount(transfer.amount, tx.symbol)}
                        signValue={getTxOperation(transfer.type, true)}
                        historicRate={historicRate}
                    />
                ))}
                {tx.type !== 'self' &&
                    tx.tokens.map((transfer, i) => {
                        const tokenFiatRateKey = getFiatRateKey(
                            tx.symbol,
                            baseCurrencyCode,
                            transfer.contract as TokenAddress,
                        );
                        const roundedTimestamp = roundTimestampToNearestPastHour(
                            tx.blockTime as Timestamp,
                        );
                        const historicTokenRate =
                            historicFiatRates?.[tokenFiatRateKey]?.[roundedTimestamp];

                        return (
                            <AmountRow
                                key={i}
                                symbol={tx.symbol}
                                blockTime={tx.blockTime}
                                label={
                                    i === 0 &&
                                    !tx.targets.length &&
                                    !tx.internalTransfers.length ? (
                                        <Translation id="AMOUNT" />
                                    ) : undefined
                                }
                                amount={convertAmountSubunitsToUnits(
                                    transfer.amount,
                                    transfer.decimals,
                                )}
                                historicRate={historicTokenRate}
                                tokenAddress={transfer.contract as TokenAddress}
                            >
                                <AmountComponent
                                    transfer={transfer}
                                    networkSymbol={tx.symbol}
                                    withLink={true}
                                    withSign={true}
                                    alignNft="flex-end"
                                    linkTypographyStyle="body-sm"
                                    data-testid={`@modal/tx-details/token-amount/${getContractAddressForNetworkSymbol(tx.symbol, transfer.contract)}`}
                                />
                            </AmountRow>
                        );
                    })}
                {cardanoWithdrawal && (
                    <AmountRow
                        symbol={tx.symbol}
                        blockTime={tx.blockTime}
                        label={<Translation id="TR_TX_WITHDRAWAL" />}
                        amount={cardanoWithdrawal}
                        signValue={getCardanoStakingSignValue(tx)}
                        historicRate={historicRate}
                    />
                )}
                {cardanoDeposit && (
                    <AmountRow
                        symbol={tx.symbol}
                        blockTime={tx.blockTime}
                        label={<Translation id="TR_TX_DEPOSIT" />}
                        amount={cardanoDeposit}
                        signValue={getCardanoStakingSignValue(tx)}
                        historicRate={historicRate}
                    />
                )}
                {/* TX FEE */}
                {isTxFeePaid(tx) && (
                    <AmountRow
                        symbol={tx.symbol}
                        blockTime={tx.blockTime}
                        label={<Translation id="TR_TX_FEE" />}
                        amount={fee}
                        signValue={new BigNumber(fee).isZero() ? undefined : 'negative'}
                        historicRate={historicRate}
                        data-testid="@modal/tx-details/fee"
                    />
                )}
            </Table.Body>
        </Table>
    );
};
