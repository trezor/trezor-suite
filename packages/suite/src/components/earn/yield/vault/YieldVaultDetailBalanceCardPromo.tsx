import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, useTranslation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { toTokenSymbol } from '@suite-common/tokens';
import { Column, IconCircle, Row, Text } from '@trezor/components';
import { TrendUpIcon } from '@trezor/icons';

import { useYieldVaultDetail } from './useYieldVaultDetail';

export const YieldVaultDetailBalanceCardPromo = () => {
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();
    const { translationString } = useTranslation();

    const { underlyingToken, hasPositionInUnderlying, depositableBalance, potentialRewards } =
        useYieldVaultDetail();

    // Yield on top of what the position earns already reads as a gain.
    const gainSign = hasPositionInUnderlying ? '+' : '';

    const formattedDepositableBalance = CryptoAmountFormatter.format(depositableBalance, {
        symbol: toTokenSymbol(underlyingToken.symbol),
        isBalance: true,
        tokenDecimals: underlyingToken.decimals,
        formatStyle: 'compact-balance',
    });

    const formattedPotentialRewards = CryptoAmountFormatter.format(potentialRewards.crypto, {
        symbol: toTokenSymbol(underlyingToken.symbol),
        isBalance: true,
        withSymbol: true,
        formatStyle: 'compact-balance',
        tokenDecimals: underlyingToken.decimals,
    });

    const formattedPotentialRewardsWithBonus = potentialRewards.bonus.reduce(
        (rewards, { token: bonusToken, crypto }) =>
            crypto === null
                ? rewards
                : translationString('TR_EARN_YIELD_VAULT_DETAIL_REWARDS_WITH_BONUS', {
                      rewards,
                      bonusRewards: `${gainSign}${CryptoAmountFormatter.format(crypto, {
                          symbol: bonusToken.symbol,
                          isBalance: true,
                          withSymbol: true,
                          formatStyle: 'compact-balance',
                          tokenDecimals: bonusToken.decimals,
                      })}`,
                  }),
        `${gainSign}${formattedPotentialRewards}`,
    );

    const formattedPotientialRewardsInFiat = potentialRewards.fiat
        ? BaseCurrencyAmountFormatter.format(potentialRewards.fiat)
        : undefined;

    return (
        <Row padding={{ horizontal: 20, vertical: 12 }} gap={12} alignItems="center">
            <IconCircle icon={TrendUpIcon} intent="brand" size={24} />

            <Row flex="1" alignItems="center" justifyContent="space-between" gap={12}>
                <Column>
                    <Text typographyStyle="body-sm-strong">
                        <Translation
                            id={
                                hasPositionInUnderlying
                                    ? 'TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_TITLE'
                                    : 'TR_EARN_YIELD_VAULT_DETAIL_EARN_TITLE'
                            }
                        />
                    </Text>

                    <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                        <HiddenPlaceholder>
                            <Translation
                                id="TR_EARN_AMOUNT_AVAILABLE"
                                values={{ amount: formattedDepositableBalance }}
                            />
                        </HiddenPlaceholder>
                    </Text>
                </Column>

                <Column alignItems="flex-end">
                    {formattedPotientialRewardsInFiat && (
                        <Text typographyStyle="body-sm-strong" intent="brand">
                            <HiddenPlaceholder>
                                <Translation
                                    id="TR_EARN_AMOUNT_A_YEAR"
                                    values={{
                                        amount: `${gainSign}${formattedPotientialRewardsInFiat}`,
                                    }}
                                />
                            </HiddenPlaceholder>
                        </Text>
                    )}

                    <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                        <HiddenPlaceholder>{formattedPotentialRewardsWithBonus}</HiddenPlaceholder>
                    </Text>
                </Column>
            </Row>
        </Row>
    );
};
