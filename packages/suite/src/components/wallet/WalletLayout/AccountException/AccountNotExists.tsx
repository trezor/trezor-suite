import { Translation } from '@suite/intl';
import { CloudIcon } from '@trezor/icons';

import { AccountExceptionLayout } from '#src/components/wallet/AccountExceptionLayout';

/**
 * Handler for invalid router params
 * see: @wallet-actions/selectedAccountActions
 */
export const AccountNotExists = () => (
    <AccountExceptionLayout
        title={<Translation id="TR_ACCOUNT_NOT_FOUND" />}
        icon={CloudIcon}
        iconVariant="neutral"
    />
);
