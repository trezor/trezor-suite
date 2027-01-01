import { type Result, ok } from '@trezor/type-utils';

import { type LoadReferralKeyDep } from './key/createLoadReferralKey';
import { type RetrieveReferralKeyFromDeviceDep } from './key/createRetrieveReferralKeyFromDevice';
import { type SaveReferralKeyDep } from './key/createSaveReferralKey';
import { type ReferralError } from './referAFriendTypes';
import { type ReferralStandardWallet } from './referralAction';
import { type ReferralKey } from './referralKey';

export type ObtainReferralKeyDeps = LoadReferralKeyDep &
    SaveReferralKeyDep &
    RetrieveReferralKeyFromDeviceDep;

export type ObtainReferralKey = (
    wallet: ReferralStandardWallet,
) => Promise<Result<ReferralKey, ReferralError>>;

export type ObtainReferralKeyDep = { obtainReferralKey: ObtainReferralKey };

// Uses the stored key when available, otherwise derives it on the standard wallet.
export const createObtainReferralKey =
    (deps: ObtainReferralKeyDeps): ObtainReferralKey =>
    async ({ device, walletDescriptor }) => {
        const storedReferralKey = await deps.loadReferralKey({ walletDescriptor });

        if (storedReferralKey !== null) {
            return ok(storedReferralKey);
        }

        const result = await deps.retrieveReferralKeyFromDevice({ device });

        if (result.success) {
            await deps.saveReferralKey({ walletDescriptor, referralKey: result.payload });
        }

        return result;
    };
