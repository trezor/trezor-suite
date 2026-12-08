import type { AccountTable } from '@suite-common/suite-sync-storage';
import { asAccountDescriptor, createAccountKey } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import { type StaticSessionId } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

import { createWriteAccountVisibility } from './createWriteAccountVisibility';
import { createSuiteSyncStorageMock } from '../../../../mocks/mockCreateSuiteSyncStorage';

const deviceStaticSessionId: StaticSessionId = '1@2:3';
const accountDescriptor = asAccountDescriptor('accountDescriptor');
const btcSymbol = asNetworkSymbol('btc');
const accountKey = createAccountKey({
    accountDescriptor,
    networkSymbol: btcSymbol,
    deviceStaticSessionId,
});

describe(createWriteAccountVisibility.name, () => {
    it('writes only the visibility, so the stored label is left untouched', () => {
        const updateResult: ReturnType<AccountTable['update']> = ok();
        const storage = createSuiteSyncStorageMock({
            accounts: { update: mock<AccountTable['update']>(() => updateResult) },
        });

        const result = createWriteAccountVisibility()({
            storage,
            data: { deviceStaticSessionId, accountKey, isHidden: true },
        });

        expect(storage.data.accounts.update).toHaveBeenCalledWith({
            accountDescriptor,
            networkSymbol: btcSymbol,
            isHidden: true,
        });
        expect(result).toBe(updateResult);
    });
});
