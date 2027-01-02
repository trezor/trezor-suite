import { useSelector } from 'react-redux';

import { type StakingRootState, selectStakingAccountNotice } from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { IconCircle } from '@suite-native/atoms';
import {
    CompactCryptoAmountFormatter,
    CryptoToFiatAmountFormatter,
} from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { selectIsRegionRestricted } from '@suite-native/regions';

import { AccountsListItemBase } from './AccountsListItemBase';
import { TronUnassignedVotesBadge } from './TronUnassignedVotesBadge';

type DefaultAccountsListStakingItemProps = {
    account: Account;
    stakingCryptoBalance: string;
    onPress: () => void;

    hasBackground?: boolean;
    isFirst?: boolean;
    isLast?: boolean;
    badges?: React.ReactNode;
};

export const DefaultAccountsListStakingItem = ({
    account,
    stakingCryptoBalance,
    isLast,
    badges,
    ...props
}: DefaultAccountsListStakingItemProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const notice = useSelector((state: StakingRootState) =>
        selectStakingAccountNotice(state, account.key),
    );

    return (
        <AccountsListItemBase
            {...props}
            isLast={isLast}
            showDivider={!isLast}
            icon={<IconCircle name="piggyBankFilled" intent="neutral" size={32} />}
            title={<Translation id="accountList.staking" />}
            mainValue={
                <CryptoToFiatAmountFormatter
                    value={stakingCryptoBalance}
                    symbol={account.symbol}
                    isBalance
                />
            }
            secondaryValue={
                <CompactCryptoAmountFormatter
                    value={stakingCryptoBalance}
                    symbol={account.symbol}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                />
            }
            badges={
                <>
                    {badges}
                    {!isRegionRestricted && notice?.kind === 'votes-left' && (
                        <TronUnassignedVotesBadge count={notice.count} />
                    )}
                </>
            }
        />
    );
};
