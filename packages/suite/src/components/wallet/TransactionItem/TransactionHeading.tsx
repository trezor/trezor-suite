import { Translation } from '@suite/intl';
import { type PhishingDetectorId } from '@suite-common/token-definitions';
import {
    type TransactionDisplay,
    selectIsSuspiciousTransactionsBlurringEnabled,
} from '@suite-common/wallet-core';
import { Badge, BlurWrapper, Row, TextButton, Tooltip } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { HELP_CENTER_ZERO_VALUE_ATTACKS } from '@trezor/urls';

import { TransactionLabel } from '#src/components/wallet/TransactionLabel/TransactionLabel';
import { useSelector } from '#src/hooks/suite/useSelector';

const getPhishingTooltipTranslationId = (detectorId?: PhishingDetectorId) => {
    switch (detectorId) {
        case 'FAKE_TOKEN':
            return 'TR_PHISHING_TOOLTIP_FAKE_TOKEN';
        case 'UNKNOWN_TX':
            return 'TR_PHISHING_TOOLTIP_UNKNOWN_TX';
        case 'DUST_AMOUNT':
            return 'TR_PHISHING_TOOLTIP_DUST_AMOUNT';
        case 'ZERO_AMOUNT':
            return 'TR_PHISHING_TOOLTIP_ZERO_AMOUNT';
        case 'TRC10_TRANSFER':
            return 'TR_PHISHING_TOOLTIP_TRC10_TRANSFER';
        case 'UNSOLICITED_ASSET_OFFER':
            return 'TR_PHISHING_TOOLTIP_UNSOLICITED_ASSET_OFFER';
        default:
            return 'TR_ZERO_PHISHING_TOOLTIP';
    }
};

type TransactionHeadingProps = {
    transaction: WalletAccountTransaction;
    display: TransactionDisplay;
    isPending: boolean;
    /** Both ends are the user's own accounts, so nothing was sent away or received from outside. */
    isOwnAccountMove?: boolean;
    phishingDetectorId?: PhishingDetectorId;
    dataTestBase: string;
};

export const TransactionHeading = ({
    transaction,
    display,
    isPending,
    isOwnAccountMove = false,
    phishingDetectorId,
    dataTestBase,
}: TransactionHeadingProps) => {
    const isBlurringEnabled = useSelector(state =>
        selectIsSuspiciousTransactionsBlurringEnabled(state, transaction.symbol),
    );

    const label = isOwnAccountMove ? (
        <Translation id={isPending ? 'TR_NS_TX_LABEL_MOVING' : 'TR_NS_TX_LABEL_MOVED'} />
    ) : (
        <TransactionLabel transaction={transaction} display={display} isPending={isPending} />
    );

    return (
        <Tooltip
            content={
                <Translation
                    id={getPhishingTooltipTranslationId(phishingDetectorId)}
                    values={{
                        a: chunks => (
                            <TextButton
                                intent="neutral"
                                priority="secondary"
                                size="small"
                                href={HELP_CENTER_ZERO_VALUE_ATTACKS}
                            >
                                {chunks}
                            </TextButton>
                        ),
                    }}
                />
            }
            tooltipMaxWidth={320}
            isActive={display.isSuspicious}
            hasIcon
        >
            <Row gap={8}>
                <BlurWrapper $isBlurred={display.isSuspicious && isBlurringEnabled}>
                    <span data-testid={`${dataTestBase}/heading`}>
                        {isPending ? (
                            <span data-testid="@wallet/transaction/pending-heading">{label}</span>
                        ) : (
                            label
                        )}
                    </span>
                </BlurWrapper>
                {/* The pill stays sharp: it is what tells the user why the rest is blurred. */}
                {display.isSuspicious && (
                    <Badge
                        size="small"
                        intent="critical"
                        iconLeft={WarningIcon}
                        data-testid={`${dataTestBase}/suspicious`}
                    >
                        <Translation id="TR_TX_SUSPICIOUS" />
                    </Badge>
                )}
            </Row>
        </Tooltip>
    );
};
