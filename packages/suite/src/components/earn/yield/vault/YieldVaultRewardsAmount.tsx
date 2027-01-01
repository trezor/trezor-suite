import { type ReactNode } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { toTokenSymbol } from '@suite-common/tokens';

import { type YieldVaultRewards, useYieldVaultDetail } from './useYieldVaultDetail';
import { CompactCryptoAmount } from '../../common/CompactCryptoAmount';

type YieldVaultRewardsAmountProps = {
    rewards: YieldVaultRewards;
    /** Wraps each bonus amount, for example to add a plus sign. */
    bonusTranslationId?: TranslationKey;
};

/** The rewards in the underlying token, followed by the bonus rewards in their own tokens. */
export const YieldVaultRewardsAmount = ({
    rewards: { crypto: underlyingRewards, bonus },
    bonusTranslationId,
}: YieldVaultRewardsAmountProps) => {
    const { underlyingToken } = useYieldVaultDetail();

    return bonus.reduce<ReactNode>(
        (rewards, { token, crypto }) => {
            if (crypto === null) return rewards;

            const amount = (
                <CompactCryptoAmount
                    value={crypto}
                    symbol={token.symbol}
                    tokenDecimals={token.decimals}
                />
            );

            return (
                <Translation
                    id="TR_EARN_YIELD_VAULT_DETAIL_REWARDS_WITH_BONUS"
                    values={{
                        rewards,
                        bonusRewards: bonusTranslationId ? (
                            <Translation id={bonusTranslationId} values={{ amount }} />
                        ) : (
                            amount
                        ),
                    }}
                />
            );
        },
        <CompactCryptoAmount
            value={underlyingRewards}
            symbol={toTokenSymbol(underlyingToken.symbol)}
            tokenDecimals={underlyingToken.decimals}
        />,
    );
};
