import { useState } from 'react';
import { useSelector } from 'react-redux';

import { selectAccountIncludingChosenInTrading } from '@suite/account';
import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { closeModal } from '@suite/modal';
import { selectRouteName } from '@suite/router';
import { selectSelectedDevice } from '@suite-common/device';
import {
    TokenMetadataProvider,
    transactionReviewOutputsToTokenMetadataSources,
} from '@suite-common/token';
import {
    type TransactionReview,
    getIsTransactionReviewSummaryShown,
    getIsTronStakeFreeze,
    getIsTxValidityTimerShown,
    useTransactionReviewDeadline,
    useTransactionReviewOutputs,
    useTransactionReviewProgress,
} from '@suite-common/transaction-review';
import {
    type WalletCoreCompoundRootState,
    selectIsTxOutputInternal,
} from '@suite-common/wallet-core';
import {
    getStakeType,
    isDeviceReviewOnlyTransaction,
    isRbfBumpFeeTransaction,
    isRbfCancelTransaction,
} from '@suite-common/wallet-utils';
import { Modal, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { type Deferred } from '@trezor/utils';

import { ConnectModalBackdrop } from '#src/components/suite/ConnectModalBackdrop';
import { getTransactionReviewModalActionTranslation } from '#src/utils/suite/transactionReview';

import { TransactionReviewModalBottomContent } from './TransactionReviewOutputList/TransactionReviewModalBottomContent';
import { TransactionReviewModalConfirmOnDevice } from './TransactionReviewOutputList/TransactionReviewModalConfirmOnDevice';
import { TransactionReviewModalContent } from './TransactionReviewOutputList/TransactionReviewModalContent';
import { TransactionReviewOutputTimer } from './TransactionReviewOutputList/TransactionReviewOutputTimer';
import { TransactionReviewSummary } from './TransactionReviewSummary';
import { useTransactionReviewExpiry } from './useTransactionReviewExpiry';
import { ConfirmActionModal } from '../DeviceContextModal/ConfirmActionModal';
import { ExpiredTxValidityModal } from '../UserContextModal/TxDetailModal/ExpiredTxValidityModal';

export type TransactionReviewModalBodyProps = {
    decision: Deferred<boolean, string | number | undefined> | undefined;
    review: TransactionReview;
    tryAgainSignTx: () => void;
    cancelSignTx: () => void;
    isRbfConfirmedError?: boolean;
};

export const TransactionReviewModalBody = ({
    decision,
    review,
    tryAgainSignTx,
    cancelSignTx,
    isRbfConfirmedError,
}: TransactionReviewModalBodyProps) => {
    const { precomposedTx, precomposedForm, serializedTx } = review.txInfoState;

    const account = useSelector(selectAccountIncludingChosenInTrading);
    const device = useSelector(selectSelectedDevice);
    const routeName = useSelector(selectRouteName);

    const [isSending, setIsSending] = useState(false);
    const [areDetailsVisible, setAreDetailsVisible] = useState(false);

    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const outputs = useTransactionReviewOutputs({ account, precomposedTx, precomposedForm });
    const { reviewStep, isFirstStep, lastButtonRequestCode } = useTransactionReviewProgress({
        networkSymbol: account?.symbol,
        networkType: account?.networkType,
        outputs,
        precomposedTx,
        precomposedForm,
    });
    const { deadline, shouldCheckTxTimeValidity } = useTransactionReviewDeadline({
        networkType: account?.networkType,
        precomposedTx,
        precomposedForm,
    });
    const { hasTxReviewExpired, handleTryAgain } = useTransactionReviewExpiry({
        deadline,
        shouldCheckTxTimeValidity,
        serializedTx,
        isSending,
        setIsSending,
        tryAgainSignTx,
    });
    const isInternalTransfer = useSelector((state: WalletCoreCompoundRootState) =>
        selectIsTxOutputInternal(state, account?.symbol, outputs[0]),
    );

    const onCancel = () => {
        dispatch(closeModal());

        cancelSignTx();
        decision?.resolve(false);
    };

    if (!device) return null;
    if (
        !account ||
        !precomposedTx ||
        !precomposedForm ||
        (account.networkType === 'cardano' && review.source === 'stake')
    ) {
        // TODO: special case for Connect Popup
        return <ConfirmActionModal device={device} />;
    }

    if (shouldCheckTxTimeValidity && hasTxReviewExpired && !isSending) {
        return <ExpiredTxValidityModal onTryAgain={handleTryAgain} onCancel={onCancel} />;
    }

    const { symbol, networkType } = account;
    const stakeType = getStakeType(precomposedForm);
    const isBumpFeeRbfAction = isRbfBumpFeeTransaction(precomposedTx);
    const isDeviceOnlyReview = isDeviceReviewOnlyTransaction(precomposedTx);
    const isSummaryShown = getIsTransactionReviewSummaryShown({
        networkType,
        isBumpFeeRbfAction,
        isTronStakeFreeze: getIsTronStakeFreeze(networkType, precomposedForm.tronStaking),
    });
    const isTxValidityTimerShown = getIsTxValidityTimerShown({
        deadline,
        shouldCheckTxTimeValidity,
        isFirstStep,
        hasSignedTx: !!serializedTx,
        isInternalTransfer,
        isTrading: !!precomposedForm.trading?.activeSection,
        stakeType,
    });

    const getActionTranslation = (source: 'heading' | 'button') =>
        getTransactionReviewModalActionTranslation({
            symbol,
            stakeType,
            precomposedForm,
            approvalToken: precomposedTx.token,
            routeName,
            isBumpFeeRbfAction,
            isCancelRbfAction: isRbfCancelTransaction(precomposedTx),
            isSending,
            source,
        });

    const handleDetailsClick = () => {
        if (!areDetailsVisible) {
            analytics.report({
                type: events.sendDetailOpenedEvent.name,
                payload: { assetSymbol: symbol },
            });
        }

        setAreDetailsVisible(!areDetailsVisible);
    };

    // The review must label the tokens the signed transaction carries even when no
    // account holds them yet or their contract is cased differently from the stored one.
    return (
        <TokenMetadataProvider
            sources={transactionReviewOutputsToTokenMetadataSources(
                symbol,
                outputs,
                precomposedTx.token,
            )}
        >
            <ConnectModalBackdrop canSwitchDevice>
                {!isRbfConfirmedError && (
                    <TransactionReviewModalConfirmOnDevice
                        totalSteps={
                            isDeviceOnlyReview
                                ? undefined
                                : outputs.length + (isSummaryShown ? 1 : 0)
                        }
                        serializedTx={serializedTx}
                        isSending={isSending}
                        reviewStep={reviewStep}
                        onCancel={onCancel}
                    />
                )}
                <Modal.ModalBase
                    heading={
                        <Translation
                            {...(areDetailsVisible
                                ? { id: 'TR_DETAIL' }
                                : getActionTranslation('heading'))}
                        />
                    }
                    onBackClick={areDetailsVisible ? () => setAreDetailsVisible(false) : undefined}
                    description={
                        areDetailsVisible ? null : (
                            <TransactionReviewSummary
                                tx={precomposedTx}
                                account={account}
                                broadcast={precomposedForm.options.includes('broadcast')}
                                onDetailsClick={handleDetailsClick}
                                stakeType={stakeType}
                                formFeeLimit={precomposedForm.feeLimit}
                                timer={
                                    isTxValidityTimerShown ? (
                                        <Row gap={8} flex="none">
                                            <TransactionReviewOutputTimer
                                                deadline={deadline}
                                                onTryAgain={handleTryAgain}
                                                isMinimal
                                                isSending={isSending}
                                            />
                                        </Row>
                                    ) : undefined
                                }
                            />
                        )
                    }
                    bottomContent={
                        areDetailsVisible || (isDeviceOnlyReview && !serializedTx) ? null : (
                            <TransactionReviewModalBottomContent
                                decision={decision}
                                isSending={isSending}
                                onSend={setIsSending}
                                onCancel={onCancel}
                                handleTryAgain={handleTryAgain}
                                review={review}
                                actionTranslation={getActionTranslation('button')}
                                hasTxReviewExpired={hasTxReviewExpired}
                                deadline={deadline}
                                shouldCheckTxTimeValidity={shouldCheckTxTimeValidity}
                                isRbfConfirmedError={isRbfConfirmedError}
                                account={account}
                                precomposedForm={precomposedForm}
                                outputs={outputs}
                            />
                        )
                    }
                    width={isDeviceOnlyReview ? 480 : 600}
                >
                    <TransactionReviewModalContent
                        account={account}
                        precomposedTx={precomposedTx}
                        precomposedForm={precomposedForm}
                        outputs={outputs}
                        serializedTx={serializedTx}
                        reviewStep={reviewStep}
                        isFirstStep={isFirstStep}
                        lastButtonRequestCode={lastButtonRequestCode}
                        isSending={isSending}
                        isRbfConfirmedError={isRbfConfirmedError}
                        onTryAgain={handleTryAgain}
                        areDetailsVisible={areDetailsVisible}
                        deadline={deadline}
                    />
                </Modal.ModalBase>
            </ConnectModalBackdrop>
        </TokenMetadataProvider>
    );
};
