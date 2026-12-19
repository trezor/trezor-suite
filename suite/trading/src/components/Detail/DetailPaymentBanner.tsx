import { type ReactNode } from 'react';

import { Banner } from '@trezor/components';
import { ArrowSquareOutIcon } from '@trezor/icons';

type DetailPaymentBannerProps = {
    title: ReactNode;
    description: ReactNode;
};

export const DetailPaymentBanner = ({ title, description }: DetailPaymentBannerProps) => (
    <Banner
        intent="info"
        icon={ArrowSquareOutIcon}
        title={title}
        description={description}
        data-testid="@trading/transaction/detail/payment-interruption-banner"
    />
);
