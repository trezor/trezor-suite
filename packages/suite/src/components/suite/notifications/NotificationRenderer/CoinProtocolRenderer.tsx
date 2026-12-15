import styled from 'styled-components';

import { selectSelectedAccountSymbol } from '@suite/account';
import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { gotoThunk, selectRouteName } from '@suite/router';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { injectAddressValidator, selectNetworkSymbolForProtocol } from '@suite-common/networks';
import { notificationsActions } from '@suite-common/toast-notifications';
import { getNetworkDisplaySymbolName } from '@suite-common/wallet-config';
import { selectDeviceAccountsByNetworkSymbol } from '@suite-common/wallet-core';
import { Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { fillSendForm, resetProtocol } from '#src/actions/suite/protocolActions';
import { useSelector } from '#src/hooks/suite/useSelector';
import { globalSendReceiveFiltersActions } from '#src/slices/wallet/globalSendReceiveFilters';

import { ConditionalActionRenderer } from './ConditionalActionRenderer';
import type { NotificationRendererProps } from './NotificationRendererProps';

const Row = styled.span`
    display: flex;
`;

const getIcon = (symbol?: NetworkSymbol) =>
    symbol && <TokenIcon networkSymbol={symbol} size={24} />;

export const CoinProtocolRenderer = ({
    render,
    notification,
}: NotificationRendererProps<'coin-scheme-protocol'>) => {
    const { dispatch, addressValidator } = useServices(injectDispatch, injectAddressValidator);
    const selectedAccountSymbol = useSelector(selectSelectedAccountSymbol);
    const routeName = useSelector(selectRouteName);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const networkSymbol = useSelector(state =>
        selectNetworkSymbolForProtocol(state, notification.scheme),
    );
    const displaySymbol = networkSymbol && <AssetSymbol networkSymbol={networkSymbol} />;
    const networkName = networkSymbol && getNetworkDisplaySymbolName(networkSymbol);
    const networkAccounts = useSelector(state =>
        selectDeviceAccountsByNetworkSymbol(state, networkSymbol, selectedDeviceKey),
    ).filter(a => new BigNumber(a.balance).gt(0));
    const isOnSendPage = routeName === 'wallet-send' && selectedAccountSymbol === networkSymbol;

    const onCancel = (reset: boolean = true) => {
        dispatch(notificationsActions.close(notification.id));
        if (reset) {
            dispatch(resetProtocol());
        }
    };

    const handleContinue = () => {
        if (isOnSendPage) {
            dispatch(fillSendForm(true));
        } else {
            if (networkSymbol) {
                dispatch(fillSendForm(true));

                const firstAccount = networkAccounts[0];
                if (networkAccounts.length === 1 && firstAccount) {
                    dispatch(
                        gotoThunk({
                            routeName: 'wallet-send',
                            params: {
                                symbol: firstAccount.symbol,
                                accountIndex: firstAccount.index,
                                accountType: firstAccount.accountType,
                            },
                        }),
                    );
                } else {
                    dispatch(globalSendReceiveFiltersActions.setNetworkSymbol(networkSymbol));
                    dispatch(
                        gotoThunk({
                            routeName: 'suite-index',
                            params: {
                                modal: 'send',
                                networkSymbol,
                            },
                        }),
                    );
                }
            }
        }

        onCancel(false);
    };

    const renderAddress = () =>
        networkSymbol
            ? addressValidator.autocorrectAddress(networkSymbol, notification.address).address
            : notification.address;

    return (
        <ConditionalActionRenderer
            render={render}
            notification={notification}
            header={
                <Translation
                    id="TOAST_COIN_SCHEME_PROTOCOL_HEADER"
                    values={{ symbol: networkName?.toLowerCase() }}
                />
            }
            body={
                <>
                    <Row>
                        <Text typographyStyle="body-sm">{renderAddress()}</Text>
                    </Row>
                    {notification.amount && (
                        <>
                            <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                                <Translation id="TOAST_COIN_SCHEME_PROTOCOL_AMOUNT" />
                            </Text>
                            &nbsp;
                            <Text typographyStyle="body-sm">
                                {notification.amount} {displaySymbol}
                            </Text>
                        </>
                    )}
                </>
            }
            actionLabel="TR_CONTINUE"
            actionAllowed
            onAction={handleContinue}
            onCancel={onCancel}
            icon={getIcon(networkSymbol ?? undefined)}
        />
    );
};
