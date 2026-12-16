import { useSelector } from 'react-redux';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { toTokenSymbol } from '@suite-common/tokens';
import { selectBaseCurrency } from '@suite-common/wallet-core';
import { Column, Row, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { YieldVaultRewardsAmount } from './YieldVaultRewardsAmount';
import { useYieldVaultDetail } from './useYieldVaultDetail';
import { EarnPositionInfoCard } from '../../common/position/EarnPositionInfoCard';
import { EarnYieldApyTooltip } from '../../dashboard/yield/EarnYieldApyTooltip';
import { EarnProviderLogo } from '../../providers/EarnProviderLogo';
import { isEarnProviderId } from '../../providers/providerMetadata';

export const YieldVaultDetailInfoCard = () => {
    const baseCurrency = useSelector(selectBaseCurrency);
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();

    const {
        account,
        vault,
        underlyingToken,
        apy,
        yearlyRewards,
        positionInUnderlying,
        hasPositionInUnderlying,
    } = useYieldVaultDetail();

    return (
        <EarnPositionInfoCard
            rows={[
                {
                    key: 'apy',
                    label: <Translation id="TR_EARN_YIELD_VAULT_DETAIL_APY" />,
                    value: (
                        <EarnYieldApyTooltip
                            vault={vault}
                            apyPercentage={apy}
                            networkSymbol={account.symbol}
                            typographyStyle="body-sm"
                        />
                    ),
                },
                {
                    key: 'estimated-yearly-rewards',
                    isHidden: !hasPositionInUnderlying,
                    label: <Translation id="TR_EARN_YIELD_VAULT_DETAIL_ESIMATED_YEARLY_REWARDS" />,
                    value: (
                        <>
                            {apy === null ? (
                                <Text typographyStyle="body-sm">
                                    <Translation id="TR_EARN_N_A" />
                                </Text>
                            ) : (
                                <Column alignItems="flex-end" gap={0}>
                                    {yearlyRewards.fiat !== null && (
                                        <Text typographyStyle="body-sm-strong">
                                            <HiddenPlaceholder>
                                                <BaseCurrencyAmountFormatter
                                                    currency={baseCurrency.toUpperCase()}
                                                    value={yearlyRewards.fiat}
                                                />
                                            </HiddenPlaceholder>
                                        </Text>
                                    )}

                                    <Text
                                        typographyStyle="body-xs"
                                        intent="neutral"
                                        priority="secondary"
                                    >
                                        <HiddenPlaceholder>
                                            <YieldVaultRewardsAmount rewards={yearlyRewards} />
                                        </HiddenPlaceholder>
                                    </Text>
                                </Column>
                            )}
                        </>
                    ),
                },
                {
                    key: 'reward-payout',
                    label: <Translation id="TR_EARN_YIELD_VAULT_DETAIL_REWARD_PAYOUT" />,
                    value: <Translation id="TR_EARN_YIELD_VAULT_DETAIL_EVERY_BLOCK" />,
                },
                {
                    key: 'represents',
                    isHidden: !hasPositionInUnderlying,
                    label: <Translation id="TR_EARN_YIELD_VAULT_DETAIL_REPRESENTS" />,
                    value: (
                        <Row alignItems="center" gap={6}>
                            <TokenIcon
                                networkSymbol={account.symbol}
                                contractAddress={underlyingToken.vaultToken.address}
                                size={20}
                                isBordered={false}
                                isTransparent={true}
                                wrappedTokenIcon="network"
                            />

                            <HiddenPlaceholder>
                                <Text typographyStyle="body-sm" intent="neutral">
                                    <CryptoAmountFormatter
                                        value={positionInUnderlying}
                                        symbol={toTokenSymbol(underlyingToken.symbol)}
                                        isBalance
                                        tokenDecimals={underlyingToken.decimals}
                                        formatStyle="compact-balance"
                                    />
                                </Text>
                            </HiddenPlaceholder>
                        </Row>
                    ),
                },
                {
                    key: 'provider',
                    label: <Translation id="TR_EARN_YIELD_VAULT_DETAIL_PROVIDER" />,
                    value: (
                        <>
                            {isEarnProviderId(vault.providerId) ? (
                                <EarnProviderLogo provider={vault.providerId} height={16} />
                            ) : (
                                <Text typographyStyle="body-sm">{vault.providerId}</Text>
                            )}
                        </>
                    ),
                },
                {
                    key: 'vault',
                    label: <Translation id="TR_EARN_YIELD_VAULT_DETAIL_VAULT" />,
                    value: vault.outputToken?.name ?? '',
                },
            ]}
        />
    );
};
