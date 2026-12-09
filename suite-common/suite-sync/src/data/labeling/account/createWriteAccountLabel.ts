import { type WriteAccountLabel } from '@suite-common/suite-sync-types';
import { parseAccountKey } from '@suite-common/wallet-utils';
import { type WalletDescriptor, parseStaticSessionId } from '@trezor/device-utils';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    type SuiteSyncAnalyticsDep,
    getLabelAction,
    reportLabelEvent,
} from '../../../suiteSyncAnalytics';

type GetAccountLabelDep = {
    getAccountLabel: (
        walletDescriptor: WalletDescriptor | null,
        accountDescriptor: AccountDescriptor,
        networkSymbol: NetworkSymbol,
    ) => string | null;
};

export type WriteAccountLabelDeps = SuiteSyncAnalyticsDep & GetAccountLabelDep;

export const createWriteAccountLabel =
    (deps: WriteAccountLabelDeps): WriteAccountLabel =>
    ({ storage, data: { deviceStaticSessionId, accountKey, label } }) => {
        const { walletDescriptor } = parseStaticSessionId(deviceStaticSessionId);
        const { accountDescriptor, networkSymbol } = parseAccountKey(accountKey);
        const previousLabel = deps.getAccountLabel(
            walletDescriptor,
            accountDescriptor,
            networkSymbol,
        );

        const result = storage.data.accounts.update({
            accountDescriptor,
            networkSymbol,
            label,
        });

        if (result.success && label) {
            reportLabelEvent(
                deps.analytics,
                'account',
                networkSymbol,
                getLabelAction(previousLabel),
            );
        }

        return result;
    };
