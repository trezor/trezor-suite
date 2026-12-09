import { Fragment } from 'react';

import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

import { AssetDetailAccountName } from './AssetDetailAccountName';

type AssetDetailCardanoLegacyBannerProps = {
    legacyAccounts: readonly Account[];
};

export const AssetDetailCardanoLegacyBanner = ({
    legacyAccounts,
}: AssetDetailCardanoLegacyBannerProps) => (
    <Banner
        intent="critical"
        icon={WarningIcon}
        data-testid="@asset-detail/cardano-legacy-banner"
        description={
            <Translation
                id="TR_ASSET_DETAIL_CARDANO_LEGACY_BANNER"
                values={{
                    count: legacyAccounts.length,
                    accounts: legacyAccounts.map((account, index) => (
                        <Fragment key={account.key}>
                            {index > 0 && ', '}
                            <AssetDetailAccountName account={account} />
                        </Fragment>
                    )),
                }}
            />
        }
    />
);
