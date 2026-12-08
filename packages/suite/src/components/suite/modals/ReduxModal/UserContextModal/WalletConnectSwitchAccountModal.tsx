import { useMemo, useState } from 'react';

import { selectSelectedDeviceHiddenAccountIds } from '@suite/account';
import { Translation } from '@suite/intl';
import { closeModal } from '@suite/modal';
import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import { filterOutHiddenAccountsIfAnyShown } from '@suite-common/suite-sync';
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
    const { dispatch } = useServices(injectDispatch);
    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);
    const sessions = useSelector(selectSessions);
    const session = sessions.find(s => s.topic === sessionTopic);
    const accounts = useSelector(selectAllAccountsToList);
    // shallowEqual sees no keys on a Set, so it would never notice the hidden accounts change.
    const hiddenAccountIds = useSelector(selectSelectedDeviceHiddenAccountIds, Object.is);

    const selectableAccounts = useMemo<Account[]>(
        () =>
            session
                ? sortByCoin(
                      [
                          // Hidden accounts are offered only for a network with no other account.
                          ...filterOutHiddenAccountsIfAnyShown(
                              getSessionNetworks(session)
                                  .filter(network => network.status === 'active')
                                  .flatMap(network =>
                                      accounts.filter(
                                          account =>
                                              account.symbol === network.symbol &&
                                              isWalletConnectSupportedAccount(account),
                                      ),
                                  ),
                              hiddenAccountIds,
                          ),
                      ],
                      supportedNetworks,
                  )
                : [],
        [accounts, hiddenAccountIds, session, supportedNetworks],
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
