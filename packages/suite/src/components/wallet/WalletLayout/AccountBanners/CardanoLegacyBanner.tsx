import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { Banner, Link } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

type CardanoLegacyBannerProps = {
    description?: ReactNode;
};

export const CardanoLegacyBanner = ({ description }: CardanoLegacyBannerProps) => {
    const { dispatch } = useServices(injectDispatch);

    const openAccountDetails = () =>
        dispatch(gotoThunk({ routeName: 'wallet-details', preserveParams: true }));

    return (
        <Banner
            intent="critical"
            icon={WarningIcon}
            data-testid="@wallet/account-banner/cardano-legacy"
            description={
                description ?? (
                    <Translation
                        id="TR_CARDANO_LEGACY_ACCOUNT_BANNER"
                        values={{
                            details: chunks => (
                                <Link
                                    onClick={openAccountDetails}
                                    data-testid="@wallet/account-banner/cardano-legacy/details"
                                >
                                    {chunks}
                                </Link>
                            ),
                        }}
                    />
                )
            }
        />
    );
};
