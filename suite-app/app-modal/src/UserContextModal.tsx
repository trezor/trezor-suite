import { useEffect } from 'react';

import { type MODAL_CONTEXT_USER, closeModal as closeModalAction } from '@suite/modal';
import { selectIsRegionRestricted } from '@suite/regions';
import { isOnionUrl } from '@suite/tor';
import { blockchainActions, selectCustomBackends } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { UI_EVENTS } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import {
    ActivateAssetsModal,
    AddAccountModal,
    AddTokenModal,
    AdvancedCoinSettingsModal,
    ApplicationLogModal,
    AutoStartBeforeQuitModal,
    BackgroundGalleryModal,
    CancelCoinjoinModal,
    CoinjoinSuccessModal,
    ConfirmUnverifiedProceedModal,
    ConfirmUnverifiedXpubModal,
    ConfirmXpubModal,
    ConnectAddressConfirmation,
    ConnectErrorModal,
    ConnectLoadingModal,
    ConnectPermissionsModal,
    ConnectPopupTxSimulationModal,
    ConnectSelectAccount,
    CopyAddressModal,
    CriticalCoinjoinPhaseModal,
    DisableTorModal,
    DisableTorStopCoinjoinModal,
    EarnClaimModal,
    EarnInANutshellModal,
    EarnProviderConsentModal,
    EarnTxSimulationModal,
    ImportTransactionModal,
    MetadataProviderModal,
    MoreRoundsNeededModal,
    PinInvalidModal,
    PinMismatchModal,
    QrScannerModal,
    type ReduxModalProps,
    RequestEnableTorModal,
    SafetyChecksModal,
    SecurityCheckOptOutModal,
    StakeChangeDelegateModal,
    StakeModal,
    TorLoadingModal,
    TransactionReviewModal,
    TronStakeConsentModal,
    TronStakeInANutshellModal,
    TronVoteConsentModal,
    TxDetailModal,
    UnecoCoinjoinModal,
    UnhideTokenModal,
    UnstakeModal,
    WalletConnectProposalModal,
    WalletConnectSwitchAccountModal,
    WipeDeviceSuccessModal,
    useSelector,
} from '@trezor/suite';
import { exhaustive } from '@trezor/type-utils';

/** Modals opened as a result of user action */
export const UserContextModal = ({ payload }: ReduxModalProps<typeof MODAL_CONTEXT_USER>) => {
    const customBackends = useSelector(selectCustomBackends);
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const { dispatch } = useServices(injectDispatch);

    const onCancel = () => dispatch(closeModalAction());

    // A region change can arrive while a form or its onboarding is already open.
    const isRestrictedEarnModal =
        isRegionRestricted &&
        (payload.type === 'stake' ||
            payload.type === 'earn-in-a-nutshell' ||
            payload.type === 'earn-provider-consent' ||
            payload.type === 'tron-stake-in-a-nutshell' ||
            payload.type === 'tron-vote-consent');

    useEffect(() => {
        if (!isRestrictedEarnModal) return;

        if (payload.type === 'tron-vote-consent') {
            payload.decision.resolve(false);
        }

        dispatch(closeModalAction());
    }, [dispatch, isRestrictedEarnModal, payload]);

    if (isRestrictedEarnModal) return null;

    switch (payload.type) {
        case 'add-account':
            return (
                <AddAccountModal
                    device={payload.device}
                    symbol={payload.symbol}
                    isCoinjoinDisabled={payload.isCoinjoinDisabled}
                    isBackClickDisabled={payload.isBackClickDisabled}
                    onCancel={payload.onCancel ?? onCancel}
                    onConfirm={payload.onConfirm}
                />
            );
        case 'unverified-xpub':
            return <ConfirmUnverifiedXpubModal />;
        case 'unverified-address-proceed':
            return <ConfirmUnverifiedProceedModal value={payload.value} />;
        case 'xpub':
            return <ConfirmXpubModal {...payload} onCancel={onCancel} />;
        case 'device-background-gallery':
            return <BackgroundGalleryModal onCancel={onCancel} />;
        case 'device-authenticity-check-opt-out':
        case 'firmware-authenticity-checks-opt-out':
            // The key resets the confirmation, so it never carries over to the other check.
            return (
                <SecurityCheckOptOutModal
                    key={payload.type}
                    type={payload.type}
                    onCancel={onCancel}
                />
            );
        case 'qr-reader':
            return <QrScannerModal decision={payload.decision} onCancel={onCancel} />;
        case 'transaction-detail':
            return <TxDetailModal {...payload} onCancel={onCancel} />;
        case 'review-transaction':
            return <TransactionReviewModal {...payload} />;
        case 'review-transaction-rbf-previous-transaction-mined-error':
            return <TransactionReviewModal {...payload} />;
        case 'import-transaction':
            return <ImportTransactionModal {...payload} onCancel={onCancel} />;
        case 'pin-mismatch':
            return <PinMismatchModal />;
        case UI_EVENTS.PIN_INVALID_ATTEMPTS_DEPLETED:
            return <PinInvalidModal onCancel={onCancel} />;
        case 'application-log':
            return <ApplicationLogModal onCancel={onCancel} />;
        case 'metadata-provider':
            return <MetadataProviderModal onCancel={onCancel} decision={payload.decision} />;
        case 'advanced-coin-settings':
            return <AdvancedCoinSettingsModal {...payload} onCancel={onCancel} />;
        case 'activate-assets':
            return <ActivateAssetsModal onCancel={onCancel} />;
        case 'add-token':
            return <AddTokenModal {...payload} onCancel={onCancel} />;
        case 'safety-checks':
            return <SafetyChecksModal onCancel={onCancel} />;
        case 'disable-tor': {
            const onionBackends = customBackends.filter(({ urls }) => urls.every(isOnionUrl));

            return (
                <DisableTorModal
                    onionBackends={onionBackends}
                    onDisableTor={() => {
                        onionBackends.forEach(({ symbol, type, urls }) =>
                            dispatch(
                                blockchainActions.setBackend({
                                    symbol,
                                    type,
                                    urls: urls.filter(url => !isOnionUrl(url)),
                                }),
                            ),
                        );
                        payload.decision.resolve(true);
                        onCancel();
                    }}
                    onCancel={onCancel}
                    renderCoinSettings={(symbol, onClose) => (
                        <AdvancedCoinSettingsModal symbol={symbol} onCancel={onClose} />
                    )}
                />
            );
        }
        case 'request-enable-tor':
            return <RequestEnableTorModal decision={payload.decision} onCancel={onCancel} />;
        case 'disable-tor-stop-coinjoin':
            return <DisableTorStopCoinjoinModal decision={payload.decision} onCancel={onCancel} />;
        case 'tor-loading':
            return <TorLoadingModal decision={payload.decision} onCancel={onCancel} />;
        case 'cancel-coinjoin':
            return <CancelCoinjoinModal onClose={onCancel} />;
        case 'critical-coinjoin-phase':
            return (
                <CriticalCoinjoinPhaseModal
                    relatedAccountKey={payload.relatedAccountKey as AccountKey}
                />
            );
        case 'coinjoin-success':
            return (
                <CoinjoinSuccessModal relatedAccountKey={payload.relatedAccountKey as AccountKey} />
            );
        case 'more-rounds-needed':
            return <MoreRoundsNeededModal />;
        case 'uneco-coinjoin-warning':
            return <UnecoCoinjoinModal />;
        case 'earn-in-a-nutshell':
            return <EarnInANutshellModal {...payload} onCancel={onCancel} />;
        case 'tron-stake-in-a-nutshell':
            return <TronStakeInANutshellModal {...payload} onCancel={onCancel} />;
        case 'tron-stake-consent':
            return (
                <TronStakeConsentModal
                    key={isRegionRestricted ? 'freeze' : 'stake'}
                    {...payload}
                    isFreezeOnly={isRegionRestricted}
                    onCancel={onCancel}
                />
            );
        case 'tron-vote-consent':
            return <TronVoteConsentModal {...payload} onCancel={onCancel} />;
        case 'earn-provider-consent':
            return <EarnProviderConsentModal {...payload} onCancel={onCancel} />;
        case 'stake':
            return <StakeModal {...payload} onCancel={onCancel} />;
        case 'unstake':
            return <UnstakeModal onCancel={onCancel} accountKey={payload.accountKey} />;
        case 'claim':
            return <EarnClaimModal onCancel={onCancel} account={payload.account} />;
        case 'change-delegate':
            return (
                <StakeChangeDelegateModal
                    onCancel={onCancel}
                    account={payload.account}
                    drep={payload.drep}
                />
            );
        case 'copy-address':
            return (
                <CopyAddressModal
                    onCancel={onCancel}
                    address={payload.address}
                    addressType={payload.addressType}
                    copyAnalyticsFrom={payload.copyAnalyticsFrom}
                />
            );
        case 'unhide-token':
            return <UnhideTokenModal onCancel={onCancel} address={payload.address} />;
        case 'connect-popup':
            return <ConnectPermissionsModal />;
        case 'walletconnect-proposal':
            return <WalletConnectProposalModal eventId={payload.eventId} />;
        case 'walletconnect-switch-account':
            return <WalletConnectSwitchAccountModal sessionTopic={payload.sessionTopic} />;
        case 'connect-address-confirmation':
            return <ConnectAddressConfirmation />;
        case 'connect-select-account':
            return <ConnectSelectAccount />;
        case 'connect-error':
            return <ConnectErrorModal />;
        case 'connect-loading':
            return <ConnectLoadingModal />;
        case 'auto-start-before-quit':
            return <AutoStartBeforeQuitModal />;
        case 'connect-popup-tx-simulation':
            return <ConnectPopupTxSimulationModal />;
        case 'earn-tx-simulation':
            return (
                <EarnTxSimulationModal
                    decision={payload.decision}
                    data={payload.data}
                    closeModal={onCancel}
                />
            );
        case 'wipe-device-success':
            return <WipeDeviceSuccessModal />;
        default:
            return exhaustive(payload);
    }
};
