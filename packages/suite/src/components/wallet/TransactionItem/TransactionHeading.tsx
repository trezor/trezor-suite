import { Translation } from '@suite/intl';
import { type PhishingDetectorId } from '@suite-common/token-definitions';
import { selectIsSuspiciousTransactionsBlurringEnabled } from '@suite-common/wallet-core';
import { getTxHeaderSymbol } from '@suite-common/wallet-utils';
import { BlurWrapper, Row, TextButton, Tooltip } from '@trezor/components';
import { isSupportedEthStakingNetworkSymbol } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { HELP_CENTER_ZERO_VALUE_ATTACKS } from '@trezor/urls';

import { useSelector } from '#src/hooks/suite/useSelector';

import { InstantStakeBadge } from './InstantStakeBadge';
import { TransactionHeader } from './TransactionHeader';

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
    accountDescriptor: string | undefined;
    isPending: boolean;
    isPhishingTransaction: boolean;
    phishingDetectorId?: PhishingDetectorId;
    dataTestBase: string;
};

export const TransactionHeading = ({
    transaction,
    accountDescriptor,
    isPending,
    isPhishingTransaction,
    phishingDetectorId,
    dataTestBase,
}: TransactionHeadingProps) => {
    const isBlurringEnabled = useSelector(state =>
        selectIsSuspiciousTransactionsBlurringEnabled(state, transaction.symbol),
    );

    const symbol = getTxHeaderSymbol(transaction);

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
            isActive={isPhishingTransaction}
            hasIcon
        >
            <BlurWrapper $isBlurred={isPhishingTransaction && isBlurringEnabled}>
                <Row gap={4} data-testid={`${dataTestBase}/heading`}>
                    <TransactionHeader transaction={transaction} isPending={isPending} />
                    {isSupportedEthStakingNetworkSymbol(transaction.symbol) && (
                        <InstantStakeBadge
                            transaction={transaction}
                            accountDescriptor={accountDescriptor}
                            symbol={symbol}
                        />
                    )}
                </Row>
            </BlurWrapper>
        </Tooltip>
    );
};
