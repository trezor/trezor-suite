import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type YieldClaimRewardsErrorProps = {
    onRetry: () => void;
};

export const YieldClaimRewardsError = ({ onRetry }: YieldClaimRewardsErrorProps) => (
    <BannerInline
        intent="warning"
        title={<Translation id="earn.yieldClaimFlowScreen.rewardsLoadError" />}
        buttonLabel={<Translation id="generic.buttons.retry" />}
        buttonProps={{ priority: 'secondary' }}
        onButtonPress={onRetry}
    />
);
