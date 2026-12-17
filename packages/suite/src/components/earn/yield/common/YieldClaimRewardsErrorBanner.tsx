import { Translation } from '@suite/intl';
import { Banner } from '@trezor/components';

type YieldClaimRewardsErrorBannerProps = {
    onRetry: () => void;
};

export const YieldClaimRewardsErrorBanner = ({ onRetry }: YieldClaimRewardsErrorBannerProps) => (
    <Banner
        icon
        intent="warning"
        title={<Translation id="TR_EARN_CLAIM_REWARDS_LOAD_ERROR" />}
        rightContent={
            <Banner.Button onClick={onRetry}>
                <Translation id="TR_TRY_AGAIN" />
            </Banner.Button>
        }
    />
);
