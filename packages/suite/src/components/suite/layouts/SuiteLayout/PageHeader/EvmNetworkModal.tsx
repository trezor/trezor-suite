import { Translation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { selectEvmAccountMembers } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { Column, GhostContainer, Modal, Row, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { NetworkIcon } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

type EvmNetworkModalProps = {
    accountKey: AccountKey;
    onSelect: (account: Account) => void;
    onCancel: () => void;
};

export const EvmNetworkModal = ({ accountKey, onSelect, onCancel }: EvmNetworkModalProps) => {
    const accounts = useSelector(state => selectEvmAccountMembers(state, accountKey));
    const { NetworkNameFormatter } = useFormatters();

    return (
        <Modal width={480} heading={<Translation id="TR_EVM_CHOOSE_NETWORK" />} onCancel={onCancel}>
            <Column>
                {accounts.map(account => (
                    <GhostContainer
                        width="100%"
                        padding={12}
                        key={account.key}
                        onClick={() => onSelect(account)}
                        data-testid={`@wallet/evm-network/${account.symbol}`}
                    >
                        <Row gap={12}>
                            <NetworkIcon networkSymbol={account.symbol} size={24} />
                            <Text typographyStyle="body-md" flex="1" align="start">
                                <NetworkNameFormatter value={account.symbol} />
                            </Text>
                            <CaretRightIcon width={16} height={16} />
                        </Row>
                    </GhostContainer>
                ))}
            </Column>
        </Modal>
    );
};
