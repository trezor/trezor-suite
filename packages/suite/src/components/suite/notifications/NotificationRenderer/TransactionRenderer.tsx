import { AccountLabeling } from '@suite/account';
import { FormattedCryptoAmount } from '@suite/amount';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { getTxAnchor, gotoThunk, selectRouteName, selectRouterApp } from '@suite/router';
import { selectDeviceThunk, selectDevices, selectSelectedDevice } from '@suite-common/device';
import {
    selectAccounts,
    selectNetworkBlockchainInfo,
    selectTransactions,
} from '@suite-common/wallet-core';
import {
    findAccountDevice,
    findAccountsByDescriptor,
    findAccountsByNetwork,
    findTransaction,
    getAccountTransactions,
    getConfirmations,
} from '@suite-common/wallet-utils';
import { Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { isStakeTypeTx } from '@trezor/network-ethereum-suite-common';
import {
    TransactionNotification,
    type TransactionNotificationType,
} from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import type { NotificationViewProps } from '#src/components/suite/notifications/Notifications/NotificationGroup/NotificationList/NotificationView';
import { useSelector } from '#src/hooks/suite/useSelector';

import type { NotificationRendererProps } from './NotificationRendererProps';
import { useTransactionNotificationIcon } from './useTransactionNotificationIcon';

type TransactionRendererProps = Omit<NotificationViewProps, 'icon'> &
    NotificationRendererProps<TransactionNotificationType>;

export const TransactionRenderer = ({ render: View, ...props }: TransactionRendererProps) => {
    const { symbol, descriptor, txid, device } = props.notification;
    const accounts = useSelector(selectAccounts);
    const transactions = useSelector(selectTransactions);
    const blockchain = useSelector(state => selectNetworkBlockchainInfo(state, symbol));
    const devices = useSelector(selectDevices);
    const currentDevice = useSelector(selectSelectedDevice);
    const routeName = useSelector(selectRouteName);
    const routerApp = useSelector(selectRouterApp);
    const { dispatch } = useServices(injectDispatch);
    const icon = useTransactionNotificationIcon(props.notification);

    const networkAccounts = findAccountsByNetwork(symbol, accounts);
    const account = findAccountsByDescriptor(descriptor, networkAccounts).at(0);

    // fallback: account not found, it should never happen tho
    if (!account) return <View {...props} icon={icon} />;

    const accountTxs = getAccountTransactions(account.key, transactions);
    const tx = findTransaction(txid, accountTxs);
    const accountDevice = findAccountDevice(account, devices);
    const confirmations = tx ? getConfirmations(tx, blockchain.blockHeight) : 0;
    // A staking transaction opens the staking position of its account, any other the account.
    const isStakingTransaction = isStakeTypeTx(tx?.ethereumSpecific?.parsedData?.methodId);
    const isTradingRoute = !!routeName?.includes('wallet-trading');
    // Keep the user inside the yield flow: the toast action navigates away (goto) which makes
    // users think the approve step is the whole transaction. Mirror the trading behavior above.
    const isYieldRoute = routerApp === 'earn-yield';
    const transactionToken = 'token' in props.notification ? props.notification.token : undefined;
    const notificationAmount =
        'amount' in props.notification ? props.notification.amount : undefined;
    // An approval prints the ticker itself, next to the amount.
    const isSymbolRenderedBesideAmount =
        props.notification.type === 'tx-approved' || props.notification.type === 'tx-revoked';
    const toastTestIdPrefix = `@toast/${props.notification.type}`;

    const handleTransactionClick = () => {
        const deviceToSelect = accountDevice || device;
        if (deviceToSelect?.id !== currentDevice?.id) {
            dispatch(selectDeviceThunk({ device: deviceToSelect }));
        }

        const txAnchor = getTxAnchor(tx?.txid);
        if (isStakingTransaction) {
            dispatch(goToStakingPositionThunk({ accountKey: account.key, anchor: txAnchor }));
        } else {
            dispatch(
                gotoThunk({
                    routeName: 'wallet-index',
                    params: {
                        accountIndex: account.index,
                        accountType: account.accountType,
                        symbol: account.symbol,
                    },
                    anchor: txAnchor,
                }),
            );
        }

        if (tx?.txid) {
            dispatch(
                openModal({
                    type: 'transaction-detail',
                    txid: tx.txid,
                    descriptor: account.descriptor,
                    symbol: account.symbol,
                    deviceState: account.deviceState,
                    flow: 'detail',
                }),
            );
        }
    };

    return (
        <View
            {...props}
            icon={icon}
            message="TOAST_TX_COMPOSED"
            messageValues={{
                content: (
                    <TransactionNotification
                        data-testid={toastTestIdPrefix}
                        message={
                            <Translation
                                id={props.message}
                                values={{
                                    ...props.messageValues,
                                    account: (
                                        <Row
                                            display="inline-flex"
                                            alignItems="center"
                                            data-testid={`${toastTestIdPrefix}/account`}
                                        >
                                            <AccountLabeling
                                                account={account}
                                                showAccountTypeBadge
                                                accountTypeBadgeSize="small"
                                            />
                                        </Row>
                                    ),
                                    confirmations,
                                }}
                            />
                        }
                        notificationType={props.notification.type}
                        symbol={props.notification.symbol}
                        token={transactionToken}
                        amount={
                            notificationAmount !== undefined ? (
                                <FormattedCryptoAmount
                                    value={notificationAmount}
                                    networkSymbol={
                                        isSymbolRenderedBesideAmount ? undefined : symbol
                                    }
                                    contractAddress={transactionToken?.contract}
                                    tokenDecimals={transactionToken?.decimals}
                                    isCompact
                                    disableHiddenPlaceholder
                                />
                            ) : undefined
                        }
                        isInfiniteApproval={
                            props.notification.type === 'tx-approved' &&
                            props.notification.isInfiniteApproval
                        }
                        unlimitedApprovalLabel={<Translation id="TR_APPROVE_AMOUNT_UNLIMITED" />}
                        renderAmount={amount => (
                            <HiddenPlaceholder data-testid={`${toastTestIdPrefix}/amount`}>
                                {amount}
                            </HiddenPlaceholder>
                        )}
                    />
                ),
            }}
            action={
                tx && !isTradingRoute && !isYieldRoute
                    ? {
                          onClick: handleTransactionClick,
                          label: 'TOAST_TX_BUTTON',
                          dataTestId: `${toastTestIdPrefix}/view-details`,
                      }
                    : undefined
            }
        />
    );
};
