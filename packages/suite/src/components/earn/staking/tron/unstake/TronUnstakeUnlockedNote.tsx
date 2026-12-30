import { FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';

import { useTronWithdrawableAmount } from '#src/hooks/earn/useTronWithdrawableAmount';

type TronUnstakeUnlockedNoteProps = {
    account: Account;
    'data-testid'?: string;
};

// The chain credits what has finished unlocking with every unstake, which neither the device nor
// the amount of the unstake shows.
export const TronUnstakeUnlockedNote = ({
    account,
    'data-testid': dataTestId = '@staking/tron-unstake/unlocked-note',
}: TronUnstakeUnlockedNoteProps) => {
    const unlockedAmount = useTronWithdrawableAmount(account);

    if (!isPositiveBalance(unlockedAmount)) {
        return null;
    }

    return (
        <Banner
            intent="info"
            data-testid={dataTestId}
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
