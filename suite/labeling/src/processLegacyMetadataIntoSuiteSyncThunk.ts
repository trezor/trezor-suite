import { featureUsed } from '@suite/feature-feedback';
import { type MetadataAddPayload } from '@suite-common/metadata-types';
import { type SuiteSyncUpdateError } from '@suite-common/suite-sync-storage';
import {
    type EnsureWalletSuiteSyncOnErrors,
    type SuiteSyncDep,
} from '@suite-common/suite-sync-types';
import { type AccountKey } from '@suite-common/wallet-types';
import type { StaticSessionId } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { type Result, type Without, exhaustive } from '@trezor/type-utils';

type ProcessMetadataMessageThunkParams = {
    deviceStaticSessionId: StaticSessionId;
    payload: Without<MetadataAddPayload, 'value'>; // dropping value, as a process of decoupling from legacy labeling
    value: string | undefined;
};

type ProcessLegacyMetadataIntoSuiteSyncThunkDeps = WithServices<SuiteSyncDep>;

/**
 * This is a compatibility thunk to map the old Metadata code to a new Evolu storage.
 *
 * @deprecated This shall be removed, once we phase out the old Metadata code.
 */
export const processLegacyMetadataIntoSuiteSyncThunk = createThunk<
    Result<void, EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError>,
    ProcessMetadataMessageThunkParams,
    { extra: ProcessLegacyMetadataIntoSuiteSyncThunkDeps }
>(
    '@suite/labeling/processMetadataMessageThunk',
    async ({ payload, deviceStaticSessionId, value }, { dispatch, extra: { services } }) => {
        const labelType = payload.type;

        if (value) {
            dispatch(featureUsed('suite-sync'));
        }

        switch (labelType) {
            case 'walletLabel':
                return await services.suiteSync.labeling.updateWalletLabel({
                    deviceStaticSessionId,
                    label: value ?? null,
                });

            case 'accountLabel':
                return await services.suiteSync.labeling.updateAccountLabel({
                    deviceStaticSessionId,
                    accountKey: payload.entityKey as AccountKey,
                    label: value ?? null,
                });

            case 'addressLabel':
                return await services.suiteSync.labeling.updateAddressLabel({
                    deviceStaticSessionId,
                    address: payload.defaultValue, // `payload.defaultValue` is the Address. For example: `"bc1q9mnl3ae6dra54uu2n9hp3d4jwkt0c2ux5l79ja"`
                    // The `payload.entityKey` is something else. For example `zpub6rY6av7j6m7Lnd6rgqw5jffjX2rgeirDWWivEmFDMCKxt7FkWD5XQSrXCSW2Vsh3vnqUo1r9XjoGZiW41jqfEBkrxxdPnS15QhwJFjwfZ1U-btc-momP8m1p6w1nteR3hNREZjNc48buvpPv8K@BCCD2503E021276E78A8EBB2:2`
                    label: value ?? null,
                    accountDescriptor: asAccountDescriptor(payload.accountDescriptor),
                    networkSymbol: payload.networkSymbol as NetworkSymbol,
                });

            case 'outputLabel':
                return await services.suiteSync.labeling.updateOutputLabel({
                    deviceStaticSessionId,
                    txId: payload.txid,
                    txTargetId: `${payload.outputIndex}`,
                    label: value ?? null,
                    accountDescriptor: asAccountDescriptor(payload.accountDescriptor),
                    networkSymbol: payload.networkSymbol as NetworkSymbol,
                });

            default:
                return exhaustive(labelType);
        }
    },
);
