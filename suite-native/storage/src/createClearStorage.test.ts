import { createMockDeps } from '@trezor/dependency-injection';

import { type ClearStorageDeps, createClearStorage } from './createClearStorage';
import { ENCRYPTED_STORAGE_ID } from './mmkvStorage';
import { mockMMKV } from '../mocks/mockMMKV';

describe('createClearStorage', () => {
    it('deletes encrypted storage that never opened', () => {
        const deps = createMockDeps<ClearStorageDeps>({
            deleteMMKV: () => true,
            unencryptedStorage: mockMMKV(),
            reportClearStorage: () => {},
        });
        const clearStorage = createClearStorage(deps);

        clearStorage({ mmkvInstance: null });

        expect(deps.reportClearStorage).toHaveBeenCalledTimes(1);
        expect(deps.deleteMMKV).toHaveBeenCalledTimes(1);
        expect(deps.deleteMMKV).toHaveBeenCalledWith(ENCRYPTED_STORAGE_ID);
    });

    it('clears open encrypted storage instead of deleting it', () => {
        const mmkvInstance = mockMMKV();
        mmkvInstance.set('test-key', 'test-value');
        const deps = createMockDeps<ClearStorageDeps>({
            deleteMMKV: null,
            unencryptedStorage: mockMMKV(),
            reportClearStorage: () => {},
        });
        const clearStorage = createClearStorage(deps);

        clearStorage({ mmkvInstance });

        expect(mmkvInstance.getString('test-key')).toBeUndefined();
        expect(deps.deleteMMKV).not.toHaveBeenCalled();
    });

    it('clears unencrypted storage', () => {
        const unencryptedStorage = mockMMKV();
        unencryptedStorage.set('test-key', 'test-value');
        const deps = createMockDeps<ClearStorageDeps>({
            deleteMMKV: () => true,
            unencryptedStorage,
            reportClearStorage: () => {},
        });
        const clearStorage = createClearStorage(deps);

        clearStorage({ mmkvInstance: null });

        expect(unencryptedStorage.getString('test-key')).toBeUndefined();
    });
});
