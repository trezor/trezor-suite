import { Translation, type TranslationKey } from '@suite/intl';
import { Banner } from '@trezor/components';

type TorWarningBannerProps = {
    message: TranslationKey;
};

export const TorWarningBanner = ({ message }: TorWarningBannerProps) => (
    <Banner intent="warning" description={<Translation id={message} />} />
);
