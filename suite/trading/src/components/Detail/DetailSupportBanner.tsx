import { Translation } from '@suite/intl';
import { Banner, Link } from '@trezor/components';

type DetailSupportBannerProps = {
    providerName: string;
    supportUrl: string;
};

export const DetailSupportBanner = ({ providerName, supportUrl }: DetailSupportBannerProps) => (
    <Banner
        intent="neutral"
        icon
        description={
            <Translation
                id="TR_TRADING_PROCESSING_SUPPORT"
                values={{
                    providerName,
                    link: chunks => <Link href={supportUrl}>{chunks}</Link>,
                }}
            />
        }
    />
);
