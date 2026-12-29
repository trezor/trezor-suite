import { type ReactNode, useState } from 'react';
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
import { TransactionReviewDetails } from './TransactionReviewDetails';
import { TransactionReviewOutputTimer } from './TransactionReviewOutputList/TransactionReviewOutputTimer';
import { TransactionReviewSummary } from './TransactionReviewSummary';
import { useTransactionReviewActionTranslation } from './useTransactionReviewActionTranslation';

type TransactionReviewModalFrameProps = {
    /** Shown above the modal while the device has something to confirm. */
    pill?: ReactNode;
    footer: ReactNode;
    children: ReactNode;
};

/**
 * The modal around a transaction in review: its heading, the summary of the transaction and the
 * raw details the summary opens in place of the content.
 */
export const TransactionReviewModalFrame = ({
    pill,
    footer,
    children,
}: TransactionReviewModalFrameProps) => {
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
        onTryAgain,
    } = useTransactionReviewContext();
    const [areDetailsVisible, setAreDetailsVisible] = useState(false);
    const { analytics } = useServices(injectDesktopAnalytics);
    const headingTranslation = useTransactionReviewActionTranslation('heading');
    const isInternalTransfer = useSelector((state: WalletCoreCompoundRootState) =>
        selectIsTxOutputInternal(state, account.symbol, outputs[0]),
    );

    const stakeType = getStakeType(precomposedForm);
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
        analytics.report({
            type: events.sendDetailOpenedEvent.name,
            payload: { assetSymbol: account.symbol },
        });
        setAreDetailsVisible(true);
    };

    return (
        <ConnectModalBackdrop canSwitchDevice>
            {pill}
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
                bottomContent={areDetailsVisible ? null : footer}
                width={isDeviceReviewOnlyTransaction(precomposedTx) ? 480 : 600}
            >
                {areDetailsVisible ? (
                    <TransactionReviewDetails tx={precomposedTx} txHash={serializedTx?.tx} />
                ) : (
                    children
                )}
            </Modal.ModalBase>
        </ConnectModalBackdrop>
    );
};
