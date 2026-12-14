import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

export const isCardanoLegacyAccountWithFunds = (account: Account) =>
    account.networkType === 'cardano' &&
    account.accountType === 'legacy' &&
    isPositiveBalance(account.balance);

type CardanoLegacyBannerProps = {
    description?: ReactNode;
};

export const CardanoLegacyBanner = ({ description }: CardanoLegacyBannerProps) => (
    <Banner
        intent="critical"
        icon={WarningIcon}
        data-testid="@wallet/account-banner/cardano-legacy"
        description={description ?? <Translation id="TR_CARDANO_LEGACY_ACCOUNT_BANNER" />}
    />
);
