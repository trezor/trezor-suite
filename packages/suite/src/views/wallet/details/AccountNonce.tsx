import { useFormatters } from '@suite-common/formatters';
import { selectEvmAccountMembers } from '@suite-common/wallet-core';
import { type AccountWithNetworkType } from '@suite-common/wallet-types';
import { Column, Row, Text } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { NetworkNonce } from './NetworkNonce';

type AccountNonceProps = {
    account: AccountWithNetworkType<'ethereum'>;
};

export const AccountNonce = ({ account }: AccountNonceProps) => {
    const { NetworkNameFormatter } = useFormatters();
    const members = useSelector(state => selectEvmAccountMembers(state, account.key));

    if (!members.length) return <NetworkNonce account={account} />;

    return (
        <Column gap={12} alignItems="flex-end">
            {members.map(
                member =>
                    member.networkType === 'ethereum' && (
                        <Row key={member.key} gap={12}>
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <NetworkNameFormatter value={member.symbol} />
                            </Text>
                            <Column alignItems="flex-end">
                                <NetworkNonce showPlaceholder account={member} />
                            </Column>
                        </Row>
                    ),
            )}
        </Column>
    );
};
