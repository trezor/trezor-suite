import { useMemo, useState } from 'react';

import { Translation } from '@suite/intl';
import { closeModal } from '@suite/modal';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import { selectAllAccountsToList } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { sortByCoin } from '@suite-common/wallet-utils';
import {
    getSessionNetworks,
    isWalletConnectSupportedAccount,
    selectSessions,
    switchSelectedAccountThunk,
    walletConnectActions,
} from '@suite-common/walletconnect';
import { Column, Modal, Select } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { WalletConnectAccountOption } from './WalletConnectAccountOption';

interface WalletConnectSwitchAccountModalProps {
    sessionTopic: string;
}

export const WalletConnectSwitchAccountModal = ({
    sessionTopic,
}: WalletConnectSwitchAccountModalProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { dispatch } = useServices(injectDispatch);
    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);
    const sessions = useSelector(selectSessions);
    const session = sessions.find(s => s.topic === sessionTopic);
    const accounts = useSelector(state => selectAllAccountsToList(state, selectedDeviceKey));

    const selectableAccounts = useMemo<Account[]>(
        () =>
            session
                ? sortByCoin(
                      getSessionNetworks(session)
                          .filter(network => network.status === 'active')
                          .flatMap(network =>
                              accounts.filter(
                                  account =>
                                      account.symbol === network.symbol &&
                                      isWalletConnectSupportedAccount(account),
                              ),
                          ),
                      supportedNetworks,
                  )
                : [],
        [accounts, session, supportedNetworks],
    );
    const [selectedDefaultAccount, setSelectedDefaultAccount] = useState<Account | null>(
        selectableAccounts.find(account => account.key === session?.lastAccount?.key) ??
            selectableAccounts[0] ??
            null,
    );

    const handleSwitch = () => {
        if (selectedDefaultAccount && session) {
            dispatch(switchSelectedAccountThunk({ account: selectedDefaultAccount, sessionTopic }));
            dispatch(
                walletConnectActions.saveSession({
                    ...session,
                    lastAccount: selectedDefaultAccount,
                }),
            );
        }
        dispatch(closeModal());
    };
    const handleCancel = () => {
        dispatch(closeModal());
    };

    return (
        <Modal
            bottomContent={
                <>
                    <Modal.Button intent="brand" onClick={handleSwitch}>
                        <Translation id="TR_CONFIRM" />
                    </Modal.Button>
                </>
            }
            heading={<Translation id="TR_SWITCH_ACCOUNT" />}
            onCancel={handleCancel}
        >
            <Column gap={8}>
                <Select
                    isSearchable={false}
                    isClearable={false}
                    size="large"
                    isMenuFullWidth
                    value={selectedDefaultAccount}
                    options={selectableAccounts}
                    formatOptionLabel={account => <WalletConnectAccountOption account={account} />}
                    onChange={setSelectedDefaultAccount}
                />
            </Column>
        </Modal>
    );
};
