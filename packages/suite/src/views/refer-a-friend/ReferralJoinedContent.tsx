import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';

import {
    type ReferralActiveAccount,
    type ReferralProgram,
    getReferralRewardsSummary,
    selectReferralWallet,
    selectReferralWalletRequestState,
} from '@suite-common/refer-a-friend';

import { ReferralLinkCard } from './ReferralLinkCard';
import { ReferralLoading } from './ReferralLoading';
import { ReferralRewards } from './ReferralRewards';
import { ReferralStaleDataBanner } from './ReferralStaleDataBanner';

type ReferralJoinedContentProps = {
    deviceId: string;
    account: ReferralActiveAccount;
    program: ReferralProgram;
    annualRewardLimit: number;
};

export const ReferralJoinedContent = ({
    deviceId,
    account,
    program,
    annualRewardLimit,
}: ReferralJoinedContentProps) => {
    const wallet = useSelector(selectReferralWallet);
    const requestState = useSelector(selectReferralWalletRequestState);

    const { formatNumber, formatDate } = useIntl();

    const vouchers = wallet?.vouchers ?? null;
    const isLoading = requestState.status === 'idle' || requestState.status === 'loading';
    const { redemptionCount } = account;
    const { redemptionLimit } = program;
    const formatAmount = (amount: number) =>
        formatNumber(amount, {
            style: 'currency',
            currency: program.fiatCurrency,
            maximumFractionDigits: 0,
        });
    const { totalEarned } = getReferralRewardsSummary(vouchers ?? []);
    const isLimitReached = totalEarned >= annualRewardLimit || redemptionCount >= redemptionLimit;
    const nextResetDate = account.redemptionPeriodResetsAt
        ? formatDate(account.redemptionPeriodResetsAt, { dateStyle: 'long', timeZone: 'UTC' })
        : // TODO: The backend may not reset the limit, the copy needs a variant without the date.
          '-';

    return (
        <>
            <ReferralStaleDataBanner deviceId={deviceId} />
            <ReferralLinkCard
                referralLink={account.shareUrl}
                rewardAmount={formatAmount(program.rewardAmount)}
                minimumOrderAmount={formatAmount(program.minimumOrderAmount)}
                friendDiscountPercentage={program.friendDiscountPercentage}
                annualReferralLimit={redemptionLimit}
                annualRewardLimit={formatAmount(annualRewardLimit)}
                nextResetDate={nextResetDate}
                isLimitReached={vouchers !== null && isLimitReached}
            />
            {vouchers === null ? (
                // Otherwise the banner above explains why the vouchers are not there.
                isLoading && <ReferralLoading />
            ) : (
                <ReferralRewards
                    vouchers={vouchers}
                    redemptionCount={redemptionCount}
                    fiatCurrency={program.fiatCurrency}
                    annualRewardLimit={annualRewardLimit}
                    annualReferralLimit={redemptionLimit}
                />
            )}
        </>
    );
};
