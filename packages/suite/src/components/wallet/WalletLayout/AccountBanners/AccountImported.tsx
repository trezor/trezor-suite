import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Banner } from '@trezor/components';

type AccountImportedProps = {
    isImported: boolean | undefined;
    description?: ReactNode;
};

export const AccountImported = ({ isImported, description }: AccountImportedProps) =>
    isImported ? (
        <Banner
            intent="info"
            data-testid="@wallet/account-banner/imported"
            description={description ?? <Translation id="TR_ACCOUNT_IMPORTED_ANNOUNCEMENT" />}
        />
    ) : null;
