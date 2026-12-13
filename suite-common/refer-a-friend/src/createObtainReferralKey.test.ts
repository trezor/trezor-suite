import { createMockDeps } from '@trezor/dependency-injection';
import { err, ok } from '@trezor/type-utils';

import { type ObtainReferralKeyDeps, createObtainReferralKey } from './createObtainReferralKey';
import { mockReferralKey, mockReferralWallet } from '../mocks/mockReferralWallet';

const setup = () => {
    const deps = createMockDeps<ObtainReferralKeyDeps>({
        loadReferralKey: () => Promise.resolve(null),
        retrieveReferralKeyFromDevice: () => Promise.resolve(ok(mockReferralKey)),
        saveReferralKey: () => Promise.resolve(),
    });

    return { deps, obtainReferralKey: createObtainReferralKey(deps) };
};

describe('obtainReferralKey', () => {
    it('reuses a stored key without device interaction', async () => {
        const { deps, obtainReferralKey } = setup();
        deps.loadReferralKey.mockResolvedValue(mockReferralKey);

        expect(await obtainReferralKey(mockReferralWallet())).toEqual(ok(mockReferralKey));
        expect(deps.retrieveReferralKeyFromDevice).not.toHaveBeenCalled();
        expect(deps.saveReferralKey).not.toHaveBeenCalled();
    });

    it('derives and saves a missing key on the standard wallet', async () => {
        const { deps, obtainReferralKey } = setup();
        const wallet = mockReferralWallet();

        expect(await obtainReferralKey(wallet)).toEqual(ok(mockReferralKey));
        expect(deps.retrieveReferralKeyFromDevice).toHaveBeenCalledWith({ device: wallet.device });
        expect(deps.saveReferralKey).toHaveBeenCalledWith({
            walletDescriptor: wallet.walletDescriptor,
            referralKey: mockReferralKey,
        });
    });

    it('propagates device failure without saving a key', async () => {
        const { deps, obtainReferralKey } = setup();
        const failed = err({ message: 'Cancelled' });
        deps.retrieveReferralKeyFromDevice.mockResolvedValue(failed);

        expect(await obtainReferralKey(mockReferralWallet())).toEqual(failed);
        expect(deps.saveReferralKey).not.toHaveBeenCalled();
    });
});
