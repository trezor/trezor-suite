import { type ReactNode, useMemo } from 'react';
import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { type TransactionsRootState, selectAccountTransactions } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    Column,
    IconCircle,
    type IconCircleIntent,
    type IconComponent,
    Paragraph,
} from '@trezor/components';
import {
    type CoinControlPickerProps,
    type CoinControlSelection,
    type CoinControlUtxo,
} from '@trezor/network-module-suite-types';
import { typography } from '@trezor/theme';

import { UtxoSelection } from './UtxoSelection';

const Header = styled.header`
    align-items: center;
    display: flex;
    ${typography['body-sm']}
    gap: 16px;
    margin: 6px 0 12px;
`;

type UtxoSelectionListProps = Pick<
    CoinControlPickerProps,
    'renderTransactionTimestamp' | 'renderUtxoAnonymity'
> & {
    account: Account;
    selection: CoinControlSelection;
    description: ReactNode;
    heading: ReactNode;
    icon: IconComponent;
    iconIntent?: IconCircleIntent;
    utxos: CoinControlUtxo[];
    withHeader: boolean;
};

export const UtxoSelectionList = ({
    account,
    selection,
    renderTransactionTimestamp,
    renderUtxoAnonymity,
    description,
    heading,
    icon,
    iconIntent = 'neutral',
    utxos,
    withHeader,
}: UtxoSelectionListProps) => {
    const accountTransactions = useSelector((state: TransactionsRootState) =>
        selectAccountTransactions(state, account.key),
    );
    const transactionsByTxid = useMemo(
        () =>
            new Map(
                accountTransactions.map(transaction => [transaction.txid, transaction] as const),
            ),
        [accountTransactions],
    );

    return (
        <Column>
            {withHeader && (
                <Header>
                    <IconCircle icon={icon} size={64} intent={iconIntent} margin={{ left: -8 }} />
                    <div>
                        <Paragraph typographyStyle="body-md" margin={{ bottom: 4 }}>
                            {heading}
                        </Paragraph>
                        <Paragraph typographyStyle="body-md" intent="neutral" priority="secondary">
                            {description}
                        </Paragraph>
                    </div>
                </Header>
            )}
            <Column gap={4}>
                {utxos.map(utxo => (
                    <UtxoSelection
                        key={`${utxo.txid}-${utxo.vout}`}
                        account={account}
                        selection={selection}
                        renderTransactionTimestamp={renderTransactionTimestamp}
                        renderUtxoAnonymity={renderUtxoAnonymity}
                        transaction={transactionsByTxid.get(utxo.txid)}
                        utxo={utxo}
                    />
                ))}
            </Column>
        </Column>
    );
};
