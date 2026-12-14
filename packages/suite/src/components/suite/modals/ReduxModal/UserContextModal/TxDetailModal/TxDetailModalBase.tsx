import { type ReactNode } from 'react';

import { TrezorLink } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { selectIsDeviceRemembered, selectSelectedDeviceKey } from '@suite-common/device';
import { TransactionTokenMetadataProvider } from '@suite-common/token';
import { type PhishingDetectorId } from '@suite-common/token-definitions';
import { type Explorer, getNetwork } from '@suite-common/wallet-config';
import { getExplorerUrl } from '@suite-common/wallet-config/src/getExplorerUrls';
import {
    selectAccountByKey,
    selectExplorer,
    selectIsPhishingTransaction,
    selectTransactionConfirmations,
    selectTransactionIsMarkedAsNotScam,
    transactionsActions,
} from '@suite-common/wallet-core';
import { createAccountKey } from '@suite-common/wallet-types';
import { type Account } from '@suite-common/wallet-types';
import { type PendingEvmNonceStatus } from '@suite-common/wallet-utils';
import { Banner, Button, Column, Modal, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';
import { HELP_CENTER_ZERO_VALUE_ATTACKS } from '@trezor/urls';

import { useSelector } from '#src/hooks/suite/useSelector';

import { BasicTxDetails } from './BasicTxDetails';

const getPhishingBannerTranslationId = (detectorId?: PhishingDetectorId) => {
    switch (detectorId) {
        case 'FAKE_TOKEN':
            return 'TR_PHISHING_BANNER_FAKE_TOKEN';
        case 'UNKNOWN_TX':
            return 'TR_PHISHING_BANNER_UNKNOWN_TX';
        case 'DUST_AMOUNT':
            return 'TR_PHISHING_BANNER_DUST_AMOUNT';
        case 'ZERO_AMOUNT':
            return 'TR_PHISHING_BANNER_ZERO_AMOUNT';
        case 'TRC10_TRANSFER':
            return 'TR_PHISHING_BANNER_TRC10_TRANSFER';
        case 'UNSOLICITED_ASSET_OFFER':
            return 'TR_PHISHING_BANNER_UNSOLICITED_ASSET_OFFER';
        default:
            return 'TR_ZERO_PHISHING_BANNER';
    }
};

type TxDetailModalProps = {
    tx: WalletAccountTransaction;
    onCancel: () => void;
    onBackClick: (() => void) | undefined;
    heading: ReactNode;
    bottomContent: ReactNode | undefined;
    children: ReactNode;
    // Computed once by TxDetailModal (the router) and threaded down through whichever of
    // DetailModal/BumpFeeModal/CancelTransactionModal is rendered, instead of this shared base
    // independently re-fetching/recomputing the same thing.
    nonceStatus?: PendingEvmNonceStatus;
    nextNonce?: number;
};

export const TxDetailModalBase = ({
    tx,
    onCancel,
    onBackClick,
    heading,
    bottomContent,
    children,
    nonceStatus,
    nextNonce,
}: TxDetailModalProps) => {
    const accountKey = createAccountKey({
        accountDescriptor: tx.descriptor,
        networkSymbol: tx.symbol,
        deviceStaticSessionId: tx.deviceState,
    });
    const confirmations = useSelector(state =>
        selectTransactionConfirmations(state, tx.txid, accountKey),
    );
    const account = useSelector(state => selectAccountByKey(state, accountKey)) as Account;
    const network = getNetwork(account.symbol);
    const explorer = useSelector(state => selectExplorer(state, account.symbol)) as Explorer;
    // TODO(device-key): Use the device of `account` (tx.deviceState); the transaction can belong to
    // a device other than the selected one.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceRemembered = useSelector(state =>
        selectIsDeviceRemembered(state, selectedDeviceKey),
    );

    const { isPhishing: isPhishingTransaction, detectorId: phishingDetectorId } = useSelector(
        state => selectIsPhishingTransaction(state, tx.txid, accountKey),
    );
    const isTxMarkedAsNotScam = useSelector(state =>
        selectTransactionIsMarkedAsNotScam(state, tx.txid, accountKey),
    );

    const { dispatch } = useServices(injectDispatch);

    const onMarkTxAsNotScamClick = () => {
        dispatch(
            transactionsActions.markTransactionAsNotScam({
                key: accountKey,
                txid: tx.txid,
                isMarkedAsNotScam: true,
            }),
        );
    };

    const onUnmarkTxAsNotScamClick = () => {
        dispatch(
            transactionsActions.markTransactionAsNotScam({
                key: accountKey,
                txid: tx.txid,
                isMarkedAsNotScam: false,
            }),
        );
    };

    return (
        <Modal
            onCancel={onCancel}
            heading={heading}
            width={760}
            bottomContent={bottomContent}
            onBackClick={onBackClick}
            // Disable shadow bottom to make `Fees` component fully visible
            shadowBottom={false}
        >
            <Column gap={16}>
                <BasicTxDetails
                    explorerUrl={getExplorerUrl(explorer, 'tx')!}
                    explorerUrlQueryString={explorer.queryString}
                    tx={tx}
                    network={network}
                    confirmations={confirmations}
                    nonceStatus={nonceStatus}
                    nextNonce={nextNonce}
                />

                {isPhishingTransaction && (
                    <Banner
                        icon
                        intent="warning"
                        description={
                            <Translation
                                id={getPhishingBannerTranslationId(phishingDetectorId)}
                                values={{
                                    a: chunks => (
                                        <TrezorLink href={HELP_CENTER_ZERO_VALUE_ATTACKS}>
                                            {chunks}
                                        </TrezorLink>
                                    ),
                                }}
                            />
                        }
                        rightContent={
                            <Tooltip
                                content={<Translation id="TR_UNHIDE_TRANSACTION_TOOLTIP" />}
                                isActive={!isDeviceRemembered}
                            >
                                <Button
                                    intent="warning"
                                    priority="primary"
                                    size="small"
                                    onClick={onMarkTxAsNotScamClick}
                                    isDisabled={!isDeviceRemembered}
                                >
                                    <Translation id="TR_UNHIDE_TRANSACTION" />
                                </Button>
                            </Tooltip>
                        }
                    />
                )}

                {!isPhishingTransaction && isTxMarkedAsNotScam && (
                    <Banner
                        icon
                        intent="info"
                        description={<Translation id="TR_MARKED_AS_RECOGNIZED_BANNER" />}
                        rightContent={
                            <Tooltip
                                content={<Translation id="TR_HIDE_TRANSACTION_TOOLTIP" />}
                                isActive={!isDeviceRemembered}
                            >
                                <Button
                                    intent="info"
                                    priority="primary"
                                    size="small"
                                    onClick={onUnmarkTxAsNotScamClick}
                                    isDisabled={!isDeviceRemembered}
                                >
                                    <Translation id="TR_HIDE_TRANSACTION" />
                                </Button>
                            </Tooltip>
                        }
                    />
                )}

                <TransactionTokenMetadataProvider transaction={tx}>
                    {children}
                </TransactionTokenMetadataProvider>
            </Column>
        </Modal>
    );
};
