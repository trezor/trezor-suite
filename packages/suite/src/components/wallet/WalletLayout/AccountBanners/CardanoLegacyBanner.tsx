import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Banner } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

type CardanoLegacyBannerProps = {
    description?: ReactNode;
};

export const CardanoLegacyBanner = ({ description }: CardanoLegacyBannerProps) => (
    <Banner
        intent="critical"
        icon={WarningIcon}
        data-testid="@wallet/account-banner/cardano-legacy"
        description={description ?? <Translation id="TR_CARDANO_LEGACY_ACCOUNT_MOVE_ADA_BANNER" />}
    />
);
