import { type ReactNode } from 'react';

import { TotalBalanceHeadline } from '@suite/assets';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, type TranslationId } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { type TokenSymbol } from '@suite-common/tokens';
import { type BaseCurrencyAmount } from '@suite-common/wallet-types';
import { Card, Column, Divider, Icon, Row, Text } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

type EarnPositionBalanceCardProps = {
    translationId: TranslationId;
    fiatAmount: BaseCurrencyAmount | null;
    cryptoAmount: string;
    symbol: NetworkSymbol | TokenSymbol | null;
    tokenDecimals?: number | undefined;
    icon: ReactNode;
    /** A line below the crypto amount that tells how the balance is held. */
    note?: ReactNode;
    actions?: ReactNode;
    bottomContent?: ReactNode;
    /** Prefixes the test ids of the card, its fiat and its crypto amount. */
    'data-testid'?: string;
};

export const EarnPositionBalanceCard = ({
    translationId,
    fiatAmount,
    cryptoAmount,
    symbol,
    tokenDecimals,
    icon,
    note,
    actions,
    bottomContent,
    'data-testid': dataTestId,
}: EarnPositionBalanceCardProps) => {
    const { CryptoAmountFormatter } = useFormatters();

    return (
        <Card paddingType="none" data-testid={dataTestId}>
            <Column width="100%" gap={16} padding={20}>
                <Column width="100%" gap={8}>
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id={translationId} />
                    </Text>

                    <TotalBalanceHeadline
                        data-testid={dataTestId && `${dataTestId}/fiat-amount`}
                        fiatValue={fiatAmount ?? undefined}
                        fallback={<Translation id="TR_EARN_N_A" />}
                        typographyStyle="headline-lg"
                    />

                    <Row alignItems="center" gap={6}>
                        {icon}

                        <HiddenPlaceholder>
                            <Text
                                typographyStyle="body-sm"
                                intent="neutral"
                                priority="secondary"
                                data-testid={dataTestId && `${dataTestId}/crypto-amount`}
                            >
                                <CryptoAmountFormatter
                                    value={cryptoAmount}
                                    symbol={symbol ?? undefined}
                                    isBalance
                                    tokenDecimals={tokenDecimals}
                                    formatStyle="compact-balance"
                                />
                            </Text>
                        </HiddenPlaceholder>
                    </Row>

                    {note && (
                        <Row
                            alignItems="center"
                            gap={6}
                            data-testid={dataTestId && `${dataTestId}/note`}
                        >
                            <Icon as={InfoIcon} size={20} intent="neutral" priority="secondary" />

                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                {note}
                            </Text>
                        </Row>
                    )}
                </Column>

                {actions}
            </Column>

            {bottomContent && (
                <>
                    <Divider margin={0} />
                    {bottomContent}
                </>
            )}
        </Card>
    );
};
