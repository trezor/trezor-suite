import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import type { Account } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';

type AccountImportedProps = {
    account: Account | undefined;
    description?: ReactNode;
};

export const AccountImported = ({ account, description }: AccountImportedProps) =>
    account?.imported ? (
        <Banner
            intent="info"
            data-testid="@wallet/account-banner/imported"
            description={description ?? <Translation id="TR_ACCOUNT_IMPORTED_ANNOUNCEMENT" />}
        />
    ) : null;
