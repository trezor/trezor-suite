import { Translation, type TranslationKey } from '@suite/intl';
import { type AccountKeyExposureTier } from '@suite-common/key-exposure';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { Card, Column, InfoItem, Paragraph, Row } from '@trezor/components';

import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectKeyExposureSummaryByAccountKey } from '#src/selectors/wallet/keyExposureSelectors';

const TIER_EXPLANATION_IDS = {
    'hash-protected': 'TR_KEY_EXPOSURE_SPENT_FROM_EXPLANATION',
    'key-visible': 'TR_KEY_EXPOSURE_KEY_VISIBLE_EXPLANATION',
} as const satisfies Record<AccountKeyExposureTier, TranslationKey>;

type KeyExposureSummaryCardProps = {
    accountKey: AccountKey;
};

export const KeyExposureSummaryCard = ({ accountKey }: KeyExposureSummaryCardProps) => {
    const account = useSelector(state => selectAccountByKey(state, accountKey));
    const summary = useSelector(state => selectKeyExposureSummaryByAccountKey(state, accountKey));

    if (!account || !summary) {
        return null;
    }

    const { symbol } = account;

    return (
        <Card>
            <Column gap={24} alignItems="stretch">
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id={TIER_EXPLANATION_IDS[summary.tier]} />
                </Paragraph>
                <Row gap={40} justifyContent="flex-start" alignItems="flex-start">
                    <InfoItem
                        label={<Translation id="TR_KEY_EXPOSURE_EXPOSED_AMOUNT" />}
                        typographyStyle="body-md"
                        flex="0"
                    >
                        <Column gap={4}>
                            <FormattedCryptoAmount
                                value={formatNetworkAmount(summary.exposedAmount, symbol)}
                                networkSymbol={symbol}
                            />
                            <Paragraph
                                typographyStyle="body-sm"
                                intent="neutral"
                                priority="secondary"
                            >
                                <Translation
                                    id="TR_KEY_EXPOSURE_COIN_COUNT"
                                    values={{ count: summary.exposedUtxoCount }}
                                />
                                {' · '}
                                <Translation
                                    id="TR_KEY_EXPOSURE_ADDRESS_COUNT"
                                    values={{ count: summary.exposedAddressCount }}
                                />
                            </Paragraph>
                        </Column>
                    </InfoItem>
                    <InfoItem
                        label={<Translation id="TR_KEY_EXPOSURE_PROTECTED_AMOUNT" />}
                        typographyStyle="body-md"
                        flex="0"
                    >
                        <FormattedCryptoAmount
                            value={formatNetworkAmount(summary.protectedAmount, symbol)}
                            networkSymbol={symbol}
                        />
                    </InfoItem>
                </Row>
            </Column>
        </Card>
    );
};
