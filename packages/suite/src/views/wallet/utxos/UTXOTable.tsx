import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    type TransactionsRootState,
    selectAccountTransactions,
    useDisplayBaseCurrency,
} from '@suite-common/wallet-core';
import { type AccountKey, type UtxoSorting } from '@suite-common/wallet-types';
import { getUtxoOutpoint } from '@suite-common/wallet-utils';
import { Card, Table, TextButton } from '@trezor/components';
import { type AccountUtxo } from '@trezor/connect';
import { ArrowDownIcon, ArrowUpIcon, ArrowsDownUpIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { UTXORow } from './UTXORow';

const PAGE_SIZE = 25;

const sortOutputs = (outputs: AccountUtxo[], order: UtxoSorting) => {
    const byAmount = order === 'largestFirst' || order === 'smallestFirst';
    const direction = order === 'largestFirst' || order === 'newestFirst' ? -1 : 1;

    // Bitcoin amounts in satoshis fit in a safe integer. Block height is available
    // even for transactions outside the loaded history, with pending outputs first.
    const sortKey = (output: AccountUtxo) => {
        if (byAmount) return Number(output.amount);

        return output.blockHeight > 0 ? output.blockHeight : Number.MAX_SAFE_INTEGER;
    };

    return outputs.toSorted((left, right) => direction * (sortKey(left) - sortKey(right)));
};

type UTXOTableProps = {
    accountKey: AccountKey;
    symbol: NetworkSymbol;
    outputs: AccountUtxo[];
};

export const UTXOTable = ({ accountKey, symbol, outputs }: UTXOTableProps) => {
    const transactions = useSelector((state: TransactionsRootState) =>
        selectAccountTransactions(state, accountKey),
    );
    const [order, setOrder] = useState<UtxoSorting>('newestFirst');
    const [expanded, setExpanded] = useState<string>();
    const [limit, setLimit] = useState(PAGE_SIZE);
    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(symbol);

    const blockTimes = new Map(transactions.map(tx => [tx.txid, tx.blockTime]));
    const rows = sortOutputs(outputs, order).slice(0, limit);
    const isSortedByDate = order === 'newestFirst' || order === 'oldestFirst';
    const sortIcon =
        order === 'newestFirst' || order === 'largestFirst' ? ArrowDownIcon : ArrowUpIcon;
    const toggleDate = () => setOrder(order === 'newestFirst' ? 'oldestFirst' : 'newestFirst');
    const toggleAmount = () =>
        setOrder(order === 'largestFirst' ? 'smallestFirst' : 'largestFirst');

    return (
        <Card paddingType="none">
            <Table isRowHighlightedOnHover>
                <Table.Header>
                    <Table.Row>
                        <Table.Cell>
                            <Translation id="TR_ADDRESS" />
                        </Table.Cell>
                        <Table.Cell>
                            <Translation id="TR_UTXO_SOURCE" />
                        </Table.Cell>
                        <Table.Cell>
                            <TextButton
                                size="small"
                                intent="neutral"
                                iconRight={isSortedByDate ? sortIcon : ArrowsDownUpIcon}
                                onClick={toggleDate}
                            >
                                <Translation id="TR_UTXO_DATE" />
                            </TextButton>
                        </Table.Cell>
                        <Table.Cell align="end">
                            <TextButton
                                size="small"
                                intent="neutral"
                                iconRight={isSortedByDate ? ArrowsDownUpIcon : sortIcon}
                                onClick={toggleAmount}
                            >
                                <Translation id="AMOUNT" />
                            </TextButton>
                        </Table.Cell>
                        {shallDisplayBaseCurrency && (
                            <Table.Cell align="end">
                                <Translation id="TR_FOLDER_ASSET_VALUE" />
                            </Table.Cell>
                        )}
                        <Table.Cell />
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {rows.map(output => {
                        const id = getUtxoOutpoint(output);

                        return (
                            <UTXORow
                                key={id}
                                output={output}
                                symbol={symbol}
                                blockTime={blockTimes.get(output.txid)}
                                showValue={shallDisplayBaseCurrency}
                                isExpanded={id === expanded}
                                onToggle={() => setExpanded(id === expanded ? undefined : id)}
                            />
                        );
                    })}
                    {limit < outputs.length && (
                        <Table.Row isHighlightedOnHover={false}>
                            <Table.Cell colSpan={shallDisplayBaseCurrency ? 6 : 5} align="center">
                                <TextButton onClick={() => setLimit(limit + PAGE_SIZE)}>
                                    <Translation id="TR_SHOW_MORE" />
                                </TextButton>
                            </Table.Cell>
                        </Table.Row>
                    )}
                </Table.Body>
            </Table>
        </Card>
    );
};
