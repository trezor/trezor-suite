import { useState } from 'react';

import { Translation } from '@suite/intl';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { getTokens, selectAllSuccessfulAccountsToList } from '@suite-common/wallet-core';
import { type GlobalSendReceiveType } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Button, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowDownIcon, ArrowUpIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { GlobalReceiveModal } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/GlobalReceiveModal/GlobalReceiveModal';
import { GlobalSendModal } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/GlobalSendModal/GlobalSendModal';
import { useStartSendReceiveWithAnalytics } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/hooks/useStartSendReceiveWithAnalytics';
import { useSelector } from '#src/hooks/suite/useSelector';
import { globalSendReceiveFiltersActions } from '#src/slices/wallet/globalSendReceiveFilters';
import { type AccountFolder } from '#src/types/wallet/accountFolders';

import { FolderIcon } from './FolderIcon';

type AccountFolderActionsProps = { folder: AccountFolder };

export const AccountFolderActions = ({ folder }: AccountFolderActionsProps) => {
    const [modal, setModal] = useState<GlobalSendReceiveType>(null);
    const { dispatch } = useServices(injectDispatch);
    const { startSend, startReceive } = useStartSendReceiveWithAnalytics();
    const allAccounts = useSelector(selectAllSuccessfulAccountsToList);
    const tokenDefinitions = useSelector(selectTokenDefinitions);
    const byKey = new Map(allAccounts.map(account => [account.key, account]));
    const accounts = folder.accountKeys.flatMap(key => byKey.get(key) ?? []);
    const canReceive = accounts.some(account => account.accountType !== 'coinjoin');

    if (!accounts.length) return null;

    const canSend = accounts.some(({ balance, symbol, tokens }) => {
        if (isPositiveBalance(balance)) return true;
        if (!tokens?.length) return false;

        const { shownWithBalance, hiddenWithBalance } = getTokens({
            tokens,
            symbol,
            tokenDefinitions: tokenDefinitions?.[symbol]?.coin,
        });

        return shownWithBalance.length > 0 || hiddenWithBalance.length > 0;
    });

    const changeModal = (value: GlobalSendReceiveType) => {
        dispatch(globalSendReceiveFiltersActions.resetFilters());
        setModal(value);
    };

    return (
        <>
            <Row gap={8}>
                <Button
                    iconLeft={ArrowDownIcon}
                    intent="brand"
                    priority="primary"
                    onClick={() => changeModal('receive')}
                    isDisabled={!canReceive}
                    data-testid="@wallet/menu/wallet-global-receive"
                >
                    <Translation id="TR_NAV_RECEIVE" />
                </Button>
                <Button
                    iconLeft={ArrowUpIcon}
                    intent="neutral"
                    priority="secondary"
                    onClick={() => changeModal('send')}
                    isDisabled={!canSend}
                    data-testid="@wallet/menu/wallet-global-send"
                >
                    <Translation id="TR_NAV_SEND" />
                </Button>
            </Row>
            {modal === 'send' && (
                <GlobalSendModal
                    description={folder.name}
                    allowedAccounts={accounts}
                    onCancel={() => changeModal(null)}
                    onSubmit={target => {
                        changeModal(null);
                        startSend(target);
                    }}
                />
            )}
            {modal === 'receive' && (
                <GlobalReceiveModal
                    allowedAccountKeys={folder.accountKeys}
                    heading={
                        <Row as="span" gap={8} minWidth={0}>
                            <FolderIcon folder={folder} size={20} />
                            <Text typographyStyle="headline-sm" ellipsisLineCount={1}>
                                <Translation
                                    id="TR_GLOBAL_RECEIVE_IN_FOLDER"
                                    values={{ folder: folder.name }}
                                />
                            </Text>
                        </Row>
                    }
                    onCancel={() => changeModal(null)}
                    onSubmit={account => {
                        changeModal(null);
                        startReceive(account);
                    }}
                />
            )}
        </>
    );
};
