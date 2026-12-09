import { FormattedList } from 'react-intl';

import { AccountLabelText } from '@suite/account';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

const isCardanoLegacyAccount = (account: Account) =>
    account.networkType === 'cardano' && account.accountType === 'legacy';

type CardanoLegacyBannerProps = {
    account?: Account;
    /** On the ADA asset page: the accounts holding ADA. Their legacy ones are named in the banner. */
    assetAccounts?: readonly Account[];
};

export const CardanoLegacyBanner = ({ account, assetAccounts }: CardanoLegacyBannerProps) => {
    const legacyAccounts = (assetAccounts ?? (account ? [account] : [])).filter(
        isCardanoLegacyAccount,
    );

    if (legacyAccounts.length === 0) {
        return null;
    }

    return (
        <Banner
            intent="critical"
            icon={WarningIcon}
            data-testid="@wallet/account-banner/cardano-legacy"
            description={
                assetAccounts === undefined ? (
                    <Translation id="TR_ACCOUNT_TYPE_CARDANO_LEGACY_BANNER" />
                ) : (
                    <Translation
                        id="TR_ASSET_DETAIL_CARDANO_LEGACY_BANNER"
                        values={{
                            count: legacyAccounts.length,
                            accounts: (
                                <FormattedList
                                    type="unit"
                                    value={legacyAccounts.map(legacyAccount => (
                                        <AccountLabelText
                                            key={legacyAccount.key}
                                            account={legacyAccount}
                                        />
                                    ))}
                                />
                            ),
                        }}
                    />
                )
            }
        />
    );
};
