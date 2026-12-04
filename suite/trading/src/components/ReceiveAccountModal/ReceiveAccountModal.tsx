import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import { DiscoveryWarning } from '@suite/discovery';
import { Translation } from '@suite/intl';
import { cryptoIdToNetworkSymbol } from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isUtxoBased } from '@suite-common/wallet-utils';
import { CardList, Column, Modal, Row } from '@trezor/components';

import { ReceiveAccountActivateNetworkButton } from './ReceiveAccountActivateNetworkButton';
import { ReceiveAccountAddButton } from './ReceiveAccountAddButton';
import { ReceiveAccountExternalButton } from './ReceiveAccountExternalButton';
import { ReceiveAccountOption } from './ReceiveAccountOption';
import { useReceiveContext } from '../ReceiveContext/receiveContext';
import { ReceiveEmptyState } from '../ReceiveEmptyState/ReceiveEmptyState';

type ReceiveAccountModalProps = {
    accounts: Account[];
    cryptoId: CryptoId;
    canAddAccount: boolean;
    canUseExternalAddress: boolean;
    onSelectAccount: (account: Account) => void;
};

export const ReceiveAccountModal = ({
    accounts,
    cryptoId,
    canAddAccount,
    canUseExternalAddress,
    onSelectAccount,
}: ReceiveAccountModalProps) => {
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

    const receiveContext = useReceiveContext();

    const hasAccounts = accounts.length > 0;

    const handleSelectAccount = (account: Account) => {
        onSelectAccount(account);

        if (isUtxoBased(account)) {
            receiveContext.open('utxoAddressModal');
        } else {
            receiveContext.close();
        }
    };

    return (
        <Modal
            data-testid="@trading/receive-account-modal"
            heading={<Translation id="TR_TRADING_RECEIVE_SELECT_ACCOUNT" />}
            onCancel={receiveContext.close}
            width={480}
        >
            <Column gap={12}>
                {isDiscoveryRunning && <DiscoveryWarning />}

                {!hasAccounts && !isDiscoveryRunning && (
                    <ReceiveEmptyState
                        title={<Translation id="TR_TRADING_RECEIVE_NO_ACCOUNT_TITLE" />}
                        text={<Translation id="TR_TRADING_RECEIVE_NO_ACCOUNT_TEXT" />}
                    />
                )}

                {hasAccounts && (
                    <CardList>
                        {accounts.map(account => (
                            <ReceiveAccountOption
                                key={account.key}
                                account={account}
                                isDisabled={isDiscoveryRunning}
                                onSelect={handleSelectAccount}
                            />
                        ))}
                    </CardList>
                )}

                {(canAddAccount || canUseExternalAddress) && (
                    <Row gap={8}>
                        {canAddAccount &&
                            (hasAccounts ? (
                                <ReceiveAccountAddButton
                                    networkSymbol={cryptoIdToNetworkSymbol(cryptoId)}
                                />
                            ) : (
                                <ReceiveAccountActivateNetworkButton cryptoId={cryptoId} />
                            ))}
                        {canUseExternalAddress && <ReceiveAccountExternalButton />}
                    </Row>
                )}
            </Column>
        </Modal>
    );
};
