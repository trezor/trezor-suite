import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { BITCOIN_ONLY_SYMBOLS } from '@suite-common/suite-constants';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Badge, Card, Column, H3, Icon, Row, Text, Tooltip } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';
import { isArrayMember } from '@trezor/utils';

import { UtxoTable } from './UtxoTable';

type AccountUtxosProps = {
    accountKey: AccountKey;
};

export const AccountUtxos = ({ accountKey }: AccountUtxosProps) => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    if (!account || account.failed || !isArrayMember(account.symbol, BITCOIN_ONLY_SYMBOLS)) {
        return null;
    }

    const { utxo: outputs } = account;
    const isUnavailable = !outputs?.length && isPositiveBalance(account.balance);

    return (
        <Column gap={16} data-testid="@wallet/utxos">
            <Row gap={8}>
                <H3>
                    <Translation id="TR_ACCOUNT_UTXOS" />
                </H3>
                {!isUnavailable && <Badge intent="neutral">{outputs?.length ?? 0}</Badge>}
                <Tooltip content={<Translation id="TR_UTXO_DESCRIPTION" />}>
                    <Icon as={InfoIcon} size={16} intent="neutral" priority="secondary" />
                </Tooltip>
            </Row>
            {outputs?.length ? (
                <UtxoTable key={accountKey} account={account} outputs={outputs} />
            ) : (
                <Card>
                    <Row justifyContent="center" padding={{ vertical: 32 }}>
                        <Text intent="neutral" priority="secondary">
                            <Translation
                                id={isUnavailable ? 'TR_UTXO_UNAVAILABLE' : 'TR_UTXO_EMPTY'}
                            />
                        </Text>
                    </Row>
                </Card>
            )}
        </Column>
    );
};
