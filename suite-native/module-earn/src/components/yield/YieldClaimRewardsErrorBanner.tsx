import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type YieldClaimRewardsErrorBannerProps = {
    onRetry: () => void;
};

export const YieldClaimRewardsErrorBanner = ({ onRetry }: YieldClaimRewardsErrorBannerProps) => (
    <BannerInline
        intent="warning"
        title={<Translation id="earn.yieldClaimFlowScreen.rewardsLoadError" />}
        buttonLabel={<Translation id="generic.buttons.retry" />}
        buttonProps={{ priority: 'secondary' }}
        onButtonPress={onRetry}
    />
);
