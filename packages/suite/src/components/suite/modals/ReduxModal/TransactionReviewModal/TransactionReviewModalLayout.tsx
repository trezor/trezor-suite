import { useState } from 'react';
import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { getIsTxValidityTimerShown } from '@suite-common/transaction-review';
import {
    type WalletCoreCompoundRootState,
    selectIsTxOutputInternal,
} from '@suite-common/wallet-core';
import { getStakeType, isDeviceReviewOnlyTransaction } from '@suite-common/wallet-utils';
import { Modal, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { ConnectModalBackdrop } from '#src/components/suite/ConnectModalBackdrop';

import { useTransactionReviewContext } from './TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewModalBottomContent } from './TransactionReviewOutputList/TransactionReviewModalBottomContent';
import { TransactionReviewModalConfirmOnDevice } from './TransactionReviewOutputList/TransactionReviewModalConfirmOnDevice';
import { TransactionReviewModalContent } from './TransactionReviewOutputList/TransactionReviewModalContent';
import { TransactionReviewOutputTimer } from './TransactionReviewOutputList/TransactionReviewOutputTimer';
import { TransactionReviewSummary } from './TransactionReviewSummary';
import { useTransactionReviewActionTranslation } from './useTransactionReviewActionTranslation';

/** The modal of a review: the device pill, the header, the rows and the buttons. */
export const TransactionReviewModalLayout = () => {
    const {
        account,
        precomposedTx,
        precomposedForm,
        serializedTx,
        outputs,
        isFirstStep,
        deadline,
        shouldCheckTxTimeValidity,
        isSending,
        isRbfConfirmedError,
        onTryAgain,
    } = useTransactionReviewContext();
    const [areDetailsVisible, setAreDetailsVisible] = useState(false);
    const { analytics } = useServices(injectDesktopAnalytics);
    const headingTranslation = useTransactionReviewActionTranslation('heading');
    const isInternalTransfer = useSelector((state: WalletCoreCompoundRootState) =>
        selectIsTxOutputInternal(state, account.symbol, outputs[0]),
    );

    const stakeType = getStakeType(precomposedForm);
    const isDeviceOnlyReview = isDeviceReviewOnlyTransaction(precomposedTx);
    const isTxValidityTimerShown = getIsTxValidityTimerShown({
        deadline,
        shouldCheckTxTimeValidity,
        isFirstStep,
        hasSignedTx: !!serializedTx,
        isInternalTransfer,
        isTrading: !!precomposedForm.trading?.activeSection,
        stakeType,
    });

    const handleDetailsClick = () => {
        if (!areDetailsVisible) {
            analytics.report({
                type: events.sendDetailOpenedEvent.name,
                payload: { assetSymbol: account.symbol },
            });
        }

        setAreDetailsVisible(!areDetailsVisible);
    };

    return (
        <ConnectModalBackdrop canSwitchDevice>
            {!isRbfConfirmedError && <TransactionReviewModalConfirmOnDevice />}
            <Modal.ModalBase
                heading={
                    <Translation
                        {...(areDetailsVisible ? { id: 'TR_DETAIL' } : headingTranslation)}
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
                                            onTryAgain={onTryAgain}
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
                        <TransactionReviewModalBottomContent />
                    )
                }
                width={isDeviceOnlyReview ? 480 : 600}
            >
                <TransactionReviewModalContent areDetailsVisible={areDetailsVisible} />
            </Modal.ModalBase>
        </ConnectModalBackdrop>
    );
};
