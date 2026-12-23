import { useState } from 'react';

import { Translation } from '@suite/intl';
import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { buildGlobalReceiveAssetOption } from '@suite-common/receive';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import {
    getTokens,
    selectAllSuccessfulAccountsToList,
    selectEvmAccountsByKey,
} from '@suite-common/wallet-core';
import { type GlobalSendReceiveType } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Button, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowDownIcon, ArrowUpIcon } from '@trezor/icons';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { GlobalReceiveModal } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/GlobalReceiveModal/GlobalReceiveModal';
import { GlobalSendModal } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/GlobalSendModal/GlobalSendModal';
import { useStartSendReceiveWithAnalytics } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/hooks/useStartSendReceiveWithAnalytics';
import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { useSelector } from '#src/hooks/suite/useSelector';
import { expandAccountKeys } from '#src/reducers/wallet/accountFolders';
import { globalSendReceiveFiltersActions } from '#src/slices/wallet/globalSendReceiveFilters';
import { type AccountFolder } from '#src/types/wallet/accountFolders';

import { FolderIcon } from './FolderIcon';

type AccountFolderActionsProps = { folder: AccountFolder };

export const AccountFolderActions = ({ folder }: AccountFolderActionsProps) => {
    const [modal, setModal] = useState<GlobalSendReceiveType>(null);
    const { dispatch } = useServices(injectDispatch);
    const { startSend, startReceive } = useStartSendReceiveWithAnalytics();
    const { device, isDiscoveryRunning } = useDiscovery();
    const isBitcoinOnly = useSelector(selectHasBitcoinOnlyFirmware);
    const allAccounts = useSelector(selectAllSuccessfulAccountsToList);
    const tokenDefinitions = useSelector(selectTokenDefinitions);
    const byKey = new Map(allAccounts.map(account => [account.key, account]));
    const accountKeys = expandAccountKeys(folder.accountKeys, useSelector(selectEvmAccountsByKey));
    const accounts = accountKeys.flatMap(key => byKey.get(key) ?? []);
    const hasDestination = accounts.some(account => account.accountType !== 'coinjoin');
    const canReceive =
        hasDestination || (device?.connected && device.available && !isDiscoveryRunning);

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

    const heading = (
        <Row as="span" gap={8} minWidth={0}>
            <FolderIcon folder={folder} size={20} />
            <Text typographyStyle="headline-sm" ellipsisLineCount={1}>
                <Translation
                    id={
                        modal === 'send'
                            ? 'TR_GLOBAL_SEND_FROM_FOLDER'
                            : 'TR_GLOBAL_RECEIVE_IN_FOLDER'
                    }
                    values={{ folder: folder.name }}
                />
            </Text>
        </Row>
    );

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
                {folder.accountKeys.length > 0 && (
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
                )}
            </Row>
            {modal === 'send' && (
                <GlobalSendModal
                    heading={heading}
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
                    folder={{ ...folder, accountKeys }}
                    initialAsset={
                        isBitcoinOnly && !hasDestination
                            ? buildGlobalReceiveAssetOption({
                                  symbol: asNetworkSymbol('btc'),
                                  contractAddress: undefined,
                              })
                            : undefined
                    }
                    heading={heading}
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
