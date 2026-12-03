import { Translation } from '@suite/intl';
import { selectStakingProvider } from '@suite-common/earn-staking';
import { type StakingProductDescriptor } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';

import { EarnRateLabel } from '#src/components/earn/common/EarnRateLabel';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailOfferRow } from '../StakingPositionDetailOfferRow';
import { useFormatCompactAmount } from '../useFormatCompactAmount';
import { useStakingPositionDetail } from '../useStakingPositionDetail';
import { type CardanoSwitchProviderOffer as CardanoSwitchProviderOfferState } from './useCardanoSwitchProviderOffer';

type CardanoSwitchProviderOfferProps = {
    offeredDescriptor: StakingProductDescriptor | null;
    offer: CardanoSwitchProviderOfferState;
};

// What the delegation would earn a year with the provider Suite offers. A delegation that earns
// nothing would start earning, so the gain is all new; one with an outside pool earns already, so
// the offer tells the yearly amount alone.
export const CardanoSwitchProviderOffer = ({
    offeredDescriptor,
    offer: { kind, rate, rateKind, yearlyRewards },
}: CardanoSwitchProviderOfferProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();

    const { account } = useStakingPositionDetail();
    const formatAmount = useFormatCompactAmount(account.symbol);

    const providerName = useSelector(state =>
        offeredDescriptor === null
            ? undefined
            : selectStakingProvider(state, offeredDescriptor.providerId)?.name,
    );
    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, yearlyRewards, account.symbol),
    );

    const isEarningNothing = kind === 'outdated-provider' || kind === 'no-stake-pool';

    const formattedRewards = formatAmount(yearlyRewards);

    const formattedRate = <EarnRateLabel rate={rate} rateKind={rateKind ?? undefined} />;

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
            value={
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
            valueDescription={
                isEarningNothing ? (
                    <Translation
                        id="TR_EARN_STAKING_DETAIL_EARN_MORE_CRYPTO"
                        values={{ amount: formattedRewards }}
                    />
                ) : (
                    formattedRewards
                )
            }
        />
    );
};
