import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

/** A legacy Cardano account that still has ADA to move out. */
export const isCardanoLegacyAccountWithFunds = (account: Account) =>
    account.networkType === 'cardano' &&
    account.accountType === 'legacy' &&
    isPositiveBalance(account.balance);

type CardanoLegacyBannerProps = {
    accounts: readonly Account[];
    /** Replaces the copy about the account where the banner is not on that account's own page. */
    description?: ReactNode;
};

export const CardanoLegacyBanner = ({
    accounts,
    description = <Translation id="TR_ACCOUNT_TYPE_CARDANO_LEGACY_BANNER" />,
}: CardanoLegacyBannerProps) =>
    accounts.some(isCardanoLegacyAccountWithFunds) ? (
        <Banner
            intent="critical"
            icon={WarningIcon}
            data-testid="@wallet/account-banner/cardano-legacy"
            description={description}
        />
    ) : null;
