import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import type { Account } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';

type AccountImportedProps = {
    account: Account | undefined;
    /** On a page about an asset rather than the account: the asset some of which the account holds. */
    asset?: ReactNode;
};

export const AccountImported = ({ account, asset }: AccountImportedProps) =>
    account?.imported ? (
        <Banner
            intent="info"
            data-testid="@wallet/account-banner/imported"
            description={
                asset === undefined ? (
                    <Translation id="TR_ACCOUNT_IMPORTED_ANNOUNCEMENT" />
                ) : (
                    <Translation id="TR_ASSET_DETAIL_IMPORTED_ACCOUNT" values={{ asset }} />
                )
            }
        />
    ) : null;
