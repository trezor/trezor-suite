import { type ReactNode } from 'react';

import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import {
    selectBaseCurrency,
    selectHistoricFiatRates,
    selectHistoricFiatRatesByTimestamp,
} from '@suite-common/wallet-core';
import { type Timestamp, createAccountKey } from '@suite-common/wallet-types';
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
import { Table, Text } from '@trezor/components';
import { isStakeTypeTx } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

import { FormattedDate } from '#src/components/suite/FormattedDate';
import { AmountComponent } from '#src/components/wallet/AmountComponent';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useTransactionDisplay } from '#src/hooks/wallet/useTransactionDisplay';

import { DerivedAmountCells } from './DerivedAmountCells';
import { HistoricRateChange } from './HistoricRateChange';

type AmountDetailsProps = {
    tx: WalletAccountTransaction;
    isTestnet: boolean;
};

type AmountRow = {
    key: string;
    isReceived: boolean;
    cells: ReactNode;
};

// TODO: Do not show FEE for sent but not mine transactions
export const AmountDetails = ({ tx, isTestnet }: AmountDetailsProps) => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const fiatRateKey = getFiatRateKey(tx.symbol, baseCurrencyCode);

    const historicRate = useSelector(state =>
        selectHistoricFiatRatesByTimestamp(state, fiatRateKey, tx.blockTime as Timestamp),
    );

    const historicFiatRates = useSelector(selectHistoricFiatRates);
    const display = useTransactionDisplay({
        transaction: tx,
        accountKey: createAccountKey({
            accountDescriptor: tx.descriptor,
            networkSymbol: tx.symbol,
            deviceStaticSessionId: tx.deviceState,
        }),
    });

    const fee = formatNetworkAmount(tx.fee, tx.symbol);
    const amount = new BigNumber(formatNetworkAmount(tx.amount, tx.symbol));
    const cardanoWithdrawal = formatCardanoWithdrawal(tx);
    const cardanoDeposit = formatCardanoDeposit(tx);

    const txSignature = tx.ethereumSpecific?.parsedData?.methodId;
    const isStakeType = isStakeTypeTx(txSignature) || tx?.solanaSpecific?.stakeOperation?.type; // ethereum or solana staking tx
    const isStakeTypeTxNoAmount = isStakeType && amount.eq(0);

    const getAmountSignValue = () => {
        // Nothing arrived or left in a failed transaction, so the amount it meant to move has no
        // sign, as in its list row.
        if (tx.type === 'failed') return undefined;

        const txOp = getTxOperation(tx.type, true);

        if (txOp) return txOp;

        if (amount.isZero()) {
            return undefined;
        }

        return amount.isNegative() ? 'negative' : 'positive';
    };

    const nativeRateChange = tx.blockTime ? (
        <HistoricRateChange
            symbol={tx.symbol}
            historicRate={historicRate}
            historicTimestamp={tx.blockTime as Timestamp}
        />
    ) : null;

    const isNativeAmountShown =
        !isStakeTypeTxNoAmount &&
        tx.type !== 'self' &&
        !amount.isZero() &&
        (tx.targets.length > 0 || tx.type === 'joint');

    const nativeAmountRows: AmountRow[] = isNativeAmountShown
        ? [
              {
                  key: 'native',
                  isReceived: getAmountSignValue() === 'positive',
                  cells: (
                      <>
                          <Table.Cell align="end">
                              <Text intent="neutral">
                                  <FormattedCryptoAmount
                                      value={amount.abs().toString()}
                                      networkSymbol={tx.symbol}
                                      signValue={getAmountSignValue()}
                                      data-testid="@modal/tx-details/amount"
                                  />
                              </Text>
                          </Table.Cell>
                          <Table.Cell align="end">
                              <Text intent="neutral">
                                  <BaseCurrencyValue
                                      amount={amount.abs().toString()}
                                      symbol={tx.symbol}
                                      historicRate={historicRate}
                                      useHistoricRate
                                  />
                              </Text>
                          </Table.Cell>
                          <Table.Cell align="end">
                              <Text intent="neutral">
                                  <BaseCurrencyValue
                                      amount={amount.abs().toString()}
                                      symbol={tx.symbol}
                                  />
                              </Text>
                          </Table.Cell>
                          <Table.Cell align="end">{nativeRateChange}</Table.Cell>
                      </>
                  ),
              },
          ]
        : [];

    const internalTransferRows: AmountRow[] = tx.internalTransfers.map((transfer, i) => ({
        key: `internal-${i}`,
        isReceived: transfer.type === 'recv',
        cells: (
            <>
                <Table.Cell align="end">
                    <Text intent="neutral">
                        <FormattedCryptoAmount
                            value={formatNetworkAmount(transfer.amount, tx.symbol)}
                            networkSymbol={tx.symbol}
                            signValue={getTxOperation(transfer.type, true)}
                        />
                    </Text>
                </Table.Cell>
                <Table.Cell align="end">
                    <Text intent="neutral">
                        <BaseCurrencyValue
                            amount={formatNetworkAmount(transfer.amount, tx.symbol)}
                            symbol={tx.symbol}
                            historicRate={historicRate}
                            useHistoricRate
                        />
                    </Text>
                </Table.Cell>
                <Table.Cell align="end">
                    <Text intent="neutral">
                        <BaseCurrencyValue
                            amount={formatNetworkAmount(transfer.amount, tx.symbol)}
                            symbol={tx.symbol}
                        />
                    </Text>
                </Table.Cell>
                <Table.Cell align="end">{nativeRateChange}</Table.Cell>
            </>
        ),
    }));

    const tokenTransfers = tx.type === 'self' ? [] : tx.tokens;
    const tokenTransferRows: AmountRow[] = tokenTransfers.map((transfer, i) => {
        const tokenFiatRateKey = getFiatRateKey(
            tx.symbol,
            baseCurrencyCode,
            transfer.contract as TokenAddress,
        );
        const roundedTimestamp = roundTimestampToNearestPastHour(tx.blockTime as Timestamp);
        const historicTokenRate = historicFiatRates?.[tokenFiatRateKey]?.[roundedTimestamp];

        return {
            key: `token-${i}`,
            isReceived: transfer.type === 'recv',
            cells: (
                <>
                    <Table.Cell align="end">
                        <Text intent="neutral">
                            <AmountComponent
                                transfer={transfer}
                                networkSymbol={tx.symbol}
                                withLink={true}
                                withSign={true}
                                alignNft="flex-end"
                                linkTypographyStyle="body-sm"
                                data-testid={`@modal/tx-details/token-amount/${getContractAddressForNetworkSymbol(tx.symbol, transfer.contract)}`}
                            />
                        </Text>
                    </Table.Cell>
                    <Table.Cell align="end">
                        <Text intent="neutral">
                            <BaseCurrencyValue
                                amount={convertAmountSubunitsToUnits(
                                    transfer.amount,
                                    transfer.decimals,
                                )}
                                symbol={tx.symbol}
                                tokenAddress={transfer.contract as TokenAddress}
                                historicRate={historicTokenRate}
                                useHistoricRate
                            />
                        </Text>
                    </Table.Cell>
                    <Table.Cell align="end">
                        <Text intent="neutral">
                            <BaseCurrencyValue
                                amount={convertAmountSubunitsToUnits(
                                    transfer.amount,
                                    transfer.decimals,
                                )}
                                symbol={tx.symbol}
                                tokenAddress={transfer.contract as TokenAddress}
                            />
                        </Text>
                    </Table.Cell>
                    <Table.Cell align="end">
                        {tx.blockTime && (
                            <HistoricRateChange
                                symbol={tx.symbol}
                                historicRate={historicTokenRate}
                                historicTimestamp={tx.blockTime as Timestamp}
                                tokenAddress={transfer.contract as TokenAddress}
                            />
                        )}
                    </Table.Cell>
                </>
            ),
        };
    });

    // Amounts the classifier read from the calldata or the staking data, e.g. an allowance, an
    // unstaked amount or the wrapped leg of a wrap. Cardano's are its Deposit and Withdrawal rows.
    const derivedLines = tx.cardanoSpecific
        ? []
        : display.amountLines.filter(line => line.isDerived);
    const derivedLineRows: AmountRow[] = derivedLines.map((line, i) => ({
        key: `derived-${i}`,
        isReceived: line.sign === 'positive',
        cells: <DerivedAmountCells line={line} blockTime={tx.blockTime} />,
    }));

    // Every leg of the transaction, what was received first, as the classifier lists them.
    const amountRows = [
        ...nativeAmountRows,
        ...internalTransferRows,
        ...tokenTransferRows,
        ...derivedLineRows,
    ].toSorted((a, b) => Number(b.isReceived) - Number(a.isReceived));

    return (
        <Table hasBorders={false} isRowHighlightedOnHover={false} typographyStyle="body-sm">
            {!isTestnet && (
                <Table.Header>
                    <Table.Row>
                        <Table.Cell colSpan={3} align="end">
                            {tx.blockTime && (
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
                {amountRows.map((row, index) => (
                    <Table.Row key={row.key}>
                        <Table.Cell>
                            {index === 0 && (
                                <Text intent="neutral" priority="secondary">
                                    <Translation id="AMOUNT" />
                                </Text>
                            )}
                        </Table.Cell>
                        {row.cells}
                    </Table.Row>
                ))}
                {cardanoWithdrawal && (
                    <Table.Row>
                        <Table.Cell>
                            <Text intent="neutral" priority="secondary">
                                <Translation id="TR_TX_WITHDRAWAL" />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <FormattedCryptoAmount
                                    value={cardanoWithdrawal}
                                    networkSymbol={tx.symbol}
                                    signValue={getCardanoStakingSignValue(tx)}
                                />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <BaseCurrencyValue
                                    amount={cardanoWithdrawal}
                                    symbol={tx.symbol}
                                    historicRate={historicRate}
                                    useHistoricRate
                                />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <BaseCurrencyValue amount={cardanoWithdrawal} symbol={tx.symbol} />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">{nativeRateChange}</Table.Cell>
                    </Table.Row>
                )}
                {cardanoDeposit && (
                    <Table.Row>
                        <Table.Cell>
                            <Text intent="neutral" priority="secondary">
                                <Translation id="TR_TX_DEPOSIT" />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <FormattedCryptoAmount
                                    value={cardanoDeposit}
                                    networkSymbol={tx.symbol}
                                    signValue={getCardanoStakingSignValue(tx)}
                                />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <BaseCurrencyValue
                                    amount={cardanoDeposit}
                                    symbol={tx.symbol}
                                    historicRate={historicRate}
                                    useHistoricRate
                                />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <BaseCurrencyValue amount={cardanoDeposit} symbol={tx.symbol} />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">{nativeRateChange}</Table.Cell>
                    </Table.Row>
                )}
                {/* TX FEE */}
                {isTxFeePaid(tx) && (
                    <Table.Row>
                        <Table.Cell>
                            <Text intent="neutral" priority="secondary">
                                <Translation id="TR_TX_FEE" />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <FormattedCryptoAmount
                                    value={fee}
                                    networkSymbol={tx.symbol}
                                    signValue={new BigNumber(fee).isZero() ? undefined : 'negative'}
                                    data-testid="@modal/tx-details/fee"
                                />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <BaseCurrencyValue
                                    amount={fee}
                                    symbol={tx.symbol}
                                    historicRate={historicRate}
                                    useHistoricRate
                                />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <Text intent="neutral">
                                <BaseCurrencyValue amount={fee} symbol={tx.symbol} />
                            </Text>
                        </Table.Cell>
                        <Table.Cell align="end">{nativeRateChange}</Table.Cell>
                    </Table.Row>
                )}
            </Table.Body>
        </Table>
    );
};
