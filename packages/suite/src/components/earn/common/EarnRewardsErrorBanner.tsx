import { Translation, type TranslationKey } from '@suite/intl';
import { Banner } from '@trezor/components';

type EarnRewardsErrorBannerProps = {
    title: TranslationKey;
    onRetry: () => void;
};

export const EarnRewardsErrorBanner = ({ title, onRetry }: EarnRewardsErrorBannerProps) => (
    <Banner
        icon
        intent="warning"
        title={<Translation id={title} />}
        rightContent={
            <Banner.Button onClick={onRetry}>
                <Translation id="TR_RETRY" />
            </Banner.Button>
        }
    />
);
