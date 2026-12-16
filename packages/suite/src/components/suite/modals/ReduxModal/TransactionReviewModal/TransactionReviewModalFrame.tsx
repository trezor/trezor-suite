import { type ReactNode, useState } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { isDeviceReviewOnlyTransaction } from '@suite-common/wallet-utils';
import { Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { ConnectModalBackdrop } from '#src/components/suite/ConnectModalBackdrop';

import { useTransactionReviewContext } from './TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewDetails } from './TransactionReviewDetails';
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
    const { account, precomposedTx, serializedTx } = useTransactionReviewContext();
    const [areDetailsVisible, setAreDetailsVisible] = useState(false);
    const { analytics } = useServices(injectDesktopAnalytics);
    const headingTranslation = useTransactionReviewActionTranslation('heading');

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
                        <TransactionReviewSummary onDetailsClick={handleDetailsClick} />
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
