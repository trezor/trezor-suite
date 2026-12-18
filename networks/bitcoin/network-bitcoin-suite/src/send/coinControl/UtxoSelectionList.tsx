import { type ReactNode, useMemo } from 'react';

import styled from 'styled-components';

import { type Account } from '@suite-common/wallet-types';
import {
    Column,
    IconCircle,
    type IconCircleIntent,
    type IconComponent,
    Paragraph,
} from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import {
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

type UtxoSelectionListProps = {
    account: Account;
    selection: CoinControlSelection;
    transactions: readonly WalletAccountTransaction[];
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
    transactions,
    description,
    heading,
    icon,
    iconIntent = 'neutral',
    utxos,
    withHeader,
}: UtxoSelectionListProps) => {
    const transactionsByTxid = useMemo(
        () => new Map(transactions.map(transaction => [transaction.txid, transaction] as const)),
        [transactions],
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
                        transaction={transactionsByTxid.get(utxo.txid)}
                        utxo={utxo}
                    />
                ))}
            </Column>
        </Column>
    );
};
