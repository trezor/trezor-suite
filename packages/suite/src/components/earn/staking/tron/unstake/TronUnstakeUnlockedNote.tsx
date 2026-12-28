import { FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';

import { useTronWithdrawableAmount } from '#src/hooks/earn/useTronWithdrawableAmount';

import { useTronStakeContext } from '../TronStakeContext';

export const TronUnstakeUnlockedNote = () => {
    const { account } = useTronStakeContext();
    const unlockedAmount = useTronWithdrawableAmount(account);

    if (!isPositiveBalance(unlockedAmount)) {
        return null;
    }

    return (
        <Banner
            intent="info"
            data-testid="@staking/tron-unstake/unlocked-note"
            description={
                <Translation
                    id="TR_EARN_TRON_UNSTAKE_RETURNS_UNLOCKED"
                    values={{
                        amount: (
                            <FormattedCryptoAmount
                                value={unlockedAmount}
                                networkSymbol={account.symbol}
                            />
                        ),
                    }}
                />
            }
        />
    );
};
