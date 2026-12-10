import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import type { Account } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';

type AccountImportedProps = {
    account: Account | undefined;
    /** Replaces the copy about the account where the banner is not on that account's own page. */
    description?: ReactNode;
};

export const AccountImported = ({
    account,
    description = <Translation id="TR_ACCOUNT_IMPORTED_ANNOUNCEMENT" />,
}: AccountImportedProps) =>
    account?.imported ? (
        <Banner
            intent="info"
            data-testid="@wallet/account-banner/imported"
            description={description}
        />
    ) : null;
