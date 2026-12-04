import { Translation } from '@suite/intl';
import { selectStakingProvider } from '@suite-common/earn-staking';
import { useFormatters } from '@suite-common/formatters';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';
import { useSelector } from '#src/hooks/suite/useSelector';

import { useCardanoProviderUpdate } from './useCardanoProviderUpdate';
import { useCardanoSwitchProviderOffer } from './useCardanoSwitchProviderOffer';
import { StakingPositionDetailOfferRow } from '../StakingPositionDetailOfferRow';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

// What the delegation would earn a year with the provider Suite offers. A delegation that earns
// nothing would start earning, so the gain is all new; one with an outside pool earns already, so
// the offer tells the yearly amount alone.
export const CardanoSwitchProviderOffer = () => {
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();
    const formatApyValue = useFormatApy();

    const { account } = useStakingPositionDetail();
    const { offeredDescriptor } = useCardanoProviderUpdate();
    const { kind, rate, rateKind, yearlyRewards } = useCardanoSwitchProviderOffer();

    const providerName = useSelector(state =>
        offeredDescriptor === null
            ? undefined
            : selectStakingProvider(state, offeredDescriptor.providerId)?.name,
    );
    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, yearlyRewards, account.symbol),
    );

    const isEarningNothing = kind === 'outdated-provider' || kind === 'no-stake-pool';

    const formattedRewards = CryptoAmountFormatter.format(yearlyRewards, {
        symbol: account.symbol,
        isBalance: true,
        withSymbol: true,
        formatStyle: 'compact-balance',
    });

    const formattedRate =
        rateKind === 'apr' ? (
            <Translation id="TR_EARN_YIELD_BADGE_RATE_APR" values={{ apr: formatApyValue(rate) }} />
        ) : (
            <Translation id="TR_EARN_YIELD_BADGE_RATE" values={{ apy: formatApyValue(rate) }} />
        );

    const title =
        isEarningNothing || providerName === undefined ? (
            <Translation id="TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_TO_START_EARNING" />
        ) : (
            <Translation
                id="TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_TO_EARN_WITH"
                values={{ providerName }}
            />
        );

    return (
        <StakingPositionDetailOfferRow
            data-testid="@earn/staking-position/switch-provider-offer"
            title={title}
            description={
                <Translation
                    id="TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_RATE"
                    values={{ rate: formattedRate }}
                />
            }
            fiatGain={
                fiatAmount === null ? null : (
                    <Translation
                        id={
                            isEarningNothing
                                ? 'TR_EARN_STAKING_DETAIL_EARN_MORE_A_YEAR'
                                : 'TR_EARN_STAKING_DETAIL_EARN_A_YEAR'
                        }
                        values={{ amount: BaseCurrencyAmountFormatter.format(fiatAmount) }}
                    />
                )
            }
            cryptoGain={
                <Translation
                    id={
                        isEarningNothing
                            ? 'TR_EARN_STAKING_DETAIL_EARN_MORE_CRYPTO'
                            : 'TR_EARN_STAKING_DETAIL_EARN_CRYPTO'
                    }
                    values={{ amount: formattedRewards }}
                />
            }
        />
    );
};
