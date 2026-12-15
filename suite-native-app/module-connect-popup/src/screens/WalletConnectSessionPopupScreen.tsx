import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type WalletCoreCompoundRootState,
    selectAllAccountsToList,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    selectPendingProposal,
    sessionProposalApproveThunk,
    sessionProposalRejectThunk,
} from '@suite-common/walletconnect';
import { AccountsListItem } from '@suite-native/accounts';
import {
    Badge,
    BannerInline,
    BottomSheetModal,
    Button,
    Card,
    HStack,
    Text,
    TitleHeader,
    VStack,
    useBottomSheetModal,
} from '@suite-native/atoms';
import { NetworkIcon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader } from '@suite-native/navigation';
import { TxSimulationRiskBanner } from '@suite-native/tx-simulation';
import { sanitizeName } from '@trezor/connect-common';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { ConnectAppIcon } from '../components/ConnectAppIcon';

const networkStyle = prepareNativeStyle<{ isDisabled: boolean }>((_, { isDisabled }) => ({
    opacity: 1,
    extend: {
        condition: isDisabled,
        style: {
            opacity: 0.5,
        },
    },
}));

export const WalletConnectSessionPopupScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { applyStyle } = useNativeStyles();
    const navigation = useNavigation();

    const { dispatch } = useServices(injectDispatch);
    const pendingProposal = useSelector(selectPendingProposal);
    const accounts = useSelector((state: WalletCoreCompoundRootState) =>
        selectAllAccountsToList(state, selectedDeviceKey),
    );
    const selectableAccounts = useMemo<Account[]>(
        () =>
            pendingProposal?.networks
                .filter(network => network.status === 'active')
                .flatMap(network =>
                    accounts.filter(account => account.symbol === network.symbol),
                ) ?? [],
        [accounts, pendingProposal?.networks],
    );
    const [selectedDefaultAccount, setSelectedDefaultAccount] = useState<Account | null>(
        selectableAccounts[0] || null,
    );
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();

    const handleAccept = () => {
        if (pendingProposal?.eventId) {
            dispatch(
                sessionProposalApproveThunk({
                    eventId: pendingProposal?.eventId,
                    selectedDefaultAccount,
                }),
            );
        }
        if (navigation.canGoBack()) {
            navigation.goBack();
        }
    };
    const handleReject = () => {
        if (pendingProposal?.eventId) {
            dispatch(sessionProposalRejectThunk({ eventId: pendingProposal?.eventId }));
        }
        if (navigation.canGoBack()) {
            navigation.goBack();
        }
    };

    const requiredNetworksNotActivated = pendingProposal?.networks.some(
        network => network.required && network.status !== 'active',
    );
    const noNetworksActivated = !pendingProposal?.networks.some(
        network => network.status === 'active',
    );
    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const firstAccount: (typeof accounts)[number] = accounts[0];
    const accountToShow = selectedDefaultAccount ?? firstAccount;
    const [ignoreWarning, setIgnoreWarning] = useState(false);
    // The url stands in for a name with nothing visible left.
    const proposerName = sanitizeName(pendingProposal?.params.proposer.metadata.name);
    const proposerUrl = pendingProposal?.params.proposer.metadata.url;
    const isDisabled =
        !pendingProposal ||
        pendingProposal.expired ||
        (pendingProposal.isScam && !ignoreWarning) ||
        noNetworksActivated;

    return (
        <Screen header={<ScreenHeader closeActionType="close" />}>
            <VStack spacing="sp24">
                <TitleHeader
                    title={<Translation id="moduleConnectPopup.walletConnect.title" />}
                    subtitle={<Translation id="moduleConnectPopup.walletConnect.message" />}
                />

                <VStack>
                    <Text variant="body-md-strong">
                        <Translation id="moduleConnectPopup.walletConnect.app" />
                    </Text>
                    <Card>
                        <HStack alignItems="center" spacing="sp16">
                            <ConnectAppIcon
                                src={pendingProposal?.params.proposer.metadata.icons?.[0]}
                                type="walletConnect"
                                size="large"
                            />
                            <VStack flex={1} spacing="sp4">
                                <HStack flexWrap="wrap">
                                    <Text>{proposerName || proposerUrl}</Text>
                                    {!pendingProposal?.isScam &&
                                        pendingProposal?.validation === 'VALID' && (
                                            <Badge
                                                icon="check"
                                                intent="brand"
                                                label={
                                                    <Translation id="moduleConnectPopup.walletConnect.serviceStatus.verified" />
                                                }
                                            />
                                        )}
                                    {!pendingProposal?.isScam &&
                                        pendingProposal?.validation === 'UNKNOWN' && (
                                            <Badge
                                                icon="question"
                                                intent="neutral"
                                                label={
                                                    <Translation id="moduleConnectPopup.walletConnect.serviceStatus.unknown" />
                                                }
                                            />
                                        )}
                                    {(pendingProposal?.isScam ||
                                        pendingProposal?.validation === 'INVALID') && (
                                        <Badge
                                            icon="warning"
                                            intent="critical"
                                            label={
                                                <Translation id="moduleConnectPopup.walletConnect.serviceStatus.dangerous" />
                                            }
                                        />
                                    )}
                                </HStack>
                                {!!proposerName && (
                                    <Text color="contentSecondary">{proposerUrl}</Text>
                                )}
                            </VStack>
                        </HStack>
                    </Card>
                </VStack>

                <VStack>
                    <Text variant="body-md-strong">
                        <Translation id="moduleConnectPopup.walletConnect.requestedNetworks" />
                    </Text>
                    <Card>
                        <HStack flexWrap="wrap" spacing="sp16">
                            {pendingProposal?.networks
                                .filter(network => network.status !== 'unsupported')
                                .map(network => (
                                    <HStack
                                        key={network.namespaceId}
                                        alignItems="center"
                                        spacing="sp8"
                                        style={applyStyle(networkStyle, {
                                            isDisabled: network.status !== 'active',
                                        })}
                                    >
                                        {network.symbol && (
                                            <NetworkIcon symbol={network.symbol as any} size={16} />
                                        )}
                                        <Text>
                                            {network.name}
                                            {network.required && (
                                                <Text color="contentCritical">*</Text>
                                            )}
                                        </Text>
                                    </HStack>
                                ))}
                        </HStack>
                    </Card>
                </VStack>

                {!noNetworksActivated && (
                    <VStack>
                        <Text variant="body-md-strong">
                            <Translation id="moduleConnectPopup.walletConnect.selectedAccount" />
                        </Text>
                        <Card noPadding>
                            <AccountsListItem account={accountToShow} onPress={openModal} />

                            <BottomSheetModal
                                ref={bottomSheetRef}
                                isCloseDisplayed
                                title={
                                    <Translation id="moduleConnectPopup.walletConnect.selectedAccount" />
                                }
                            >
                                {selectableAccounts.map(account => (
                                    <AccountsListItem
                                        key={account.key}
                                        account={account}
                                        onPress={() => {
                                            setSelectedDefaultAccount(account);
                                            closeModal();
                                        }}
                                        hasBackground={selectedDefaultAccount?.key === account.key}
                                    />
                                ))}
                            </BottomSheetModal>
                        </Card>
                    </VStack>
                )}

                {(requiredNetworksNotActivated || noNetworksActivated) && (
                    <BannerInline
                        intent="warning"
                        title={
                            <Translation
                                id={
                                    requiredNetworksNotActivated
                                        ? 'moduleConnectPopup.walletConnect.errors.requiredNetworksNotActivated'
                                        : 'moduleConnectPopup.walletConnect.errors.noNetworksActivated'
                                }
                            />
                        }
                    />
                )}

                {pendingProposal?.isScam && (
                    <TxSimulationRiskBanner
                        intent="critical"
                        title={<Translation id="moduleConnectPopup.walletConnect.errors.isScam" />}
                        disclaimerAccepted={ignoreWarning}
                        setDisclaimerAccepted={setIgnoreWarning}
                    />
                )}

                {pendingProposal?.validation === 'INVALID' && (
                    <BannerInline
                        intent="critical"
                        title={
                            <Translation id="moduleConnectPopup.walletConnect.errors.unableToVerify" />
                        }
                    />
                )}

                {pendingProposal?.expired && (
                    <BannerInline
                        intent="warning"
                        title={
                            <Translation id="moduleConnectPopup.walletConnect.errors.requestExpired" />
                        }
                    />
                )}

                <Button
                    intent="brand"
                    priority="primary"
                    onPress={handleAccept}
                    isDisabled={isDisabled}
                >
                    <Translation id="generic.buttons.confirm" />
                </Button>

                <Button intent="neutral" priority="secondary" onPress={handleReject}>
                    <Translation id="generic.buttons.cancel" />
                </Button>
            </VStack>
        </Screen>
    );
};
