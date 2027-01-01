import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import {
    deviceInitialState,
    selectStandardWalletByDeviceId,
    selectStandardWalletDescriptorByDeviceId,
} from '@suite-common/device';
import { EncryptionUnavailable } from '@suite-common/platform-encryption';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { mock, toGetter } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { type Fetch, err, ok } from '@trezor/type-utils';

import {
    type ReferAFriendCompositionRootDeps,
    createReferAFriendCompositionRoot,
} from './createReferAFriendCompositionRoot';
import { type ActiveReferralAccount } from './referAFriendSchemas';
import {
    selectDoesReferralRecordExistForWalletDescriptor,
    selectEncryptedReferralKeyByWalletDescriptor,
    selectReferAFriendApiUrl,
} from './referAFriendSelectors';
import {
    referAFriendActions,
    referAFriendInitialState,
    referAFriendReducer,
} from './referAFriendSlice';
import { mockCipheredValue, mockReferralWallet } from '../mocks/mockReferralWallet';

const setup = (hasStandardWallet = true) => {
    const { device, walletDescriptor } = mockReferralWallet();
    const hiddenWallet = mockSuiteDevice({
        instance: 2,
        useEmptyPassphrase: false,
        state: { staticSessionId: 'hidden@device-id:2' },
    });
    const devices = hasStandardWallet ? [device, hiddenWallet] : [hiddenWallet];
    const getDeviceState = () => ({
        device: { ...deviceInitialState, devices, selectedDevice: hiddenWallet },
    });
    let referAFriend = referAFriendInitialState;
    const getState = () => ({ referAFriend });
    const { dispatch, actions } = createMockDispatch({ getState });
    const fetch = mock<Fetch>();
    // Connect overloads this method for both single and bundled requests.
    const cipherKeyValue = jest.fn().mockResolvedValue(ok({ value: mockCipheredValue }));
    const deps: ReferAFriendCompositionRootDeps = {
        dispatch: action => {
            referAFriend = referAFriendReducer(referAFriend, action);

            return dispatch(action);
        },
        getReferAFriendApiUrl: toGetter(getState, state => selectReferAFriendApiUrl(state, false)),
        getEncryptedReferralKey: toGetter(getState, selectEncryptedReferralKeyByWalletDescriptor),
        hasReferralLink: toGetter(getState, selectDoesReferralRecordExistForWalletDescriptor),
        getStandardWalletByDeviceId: toGetter(getDeviceState, selectStandardWalletByDeviceId),
        getStandardWalletDescriptorByDeviceId: toGetter(
            getDeviceState,
            selectStandardWalletDescriptorByDeviceId,
        ),
        analytics: mockAnalytics<AnalyticsSharedEvents>(),
        fetch,
        getTrezorConnect: () => ({ cipherKeyValue }),
        platformEncryption: {
            encrypt: () => Promise.resolve(err(EncryptionUnavailable('unavailable'))),
            decrypt: () => Promise.resolve(err(EncryptionUnavailable('unavailable'))),
        },
    };

    return {
        services: createReferAFriendCompositionRoot(deps),
        dispatch: deps.dispatch,
        fetch,
        cipherKeyValue,
        deviceId: device.id,
        walletDescriptor,
        actions,
    };
};

describe('createReferAFriendCompositionRoot', () => {
    it('reads the current API URL for each request', async () => {
        const { services, dispatch, fetch } = setup();
        fetch.mockRejectedValue(new TypeError('Network request failed'));

        await services.fetchReferralProgram();
        dispatch(
            referAFriendActions.setReferAFriendApiBaseUrl({ baseUrl: 'https://example.com/' }),
        );
        await services.fetchReferralProgram();

        expect(fetch).toHaveBeenCalledTimes(2);
        expect(fetch).toHaveBeenLastCalledWith('https://example.com/v1/program', expect.anything());
        services.dispose();
    });

    it('returns a fetch error and finishes the pending leave', async () => {
        const { services, fetch, deviceId, actions, walletDescriptor } = setup();
        fetch.mockRejectedValue(new TypeError('Network request failed'));

        expect(await services.leaveReferralProgram({ deviceId })).toEqual(
            err({ message: 'Network request failed' }),
        );
        expect(actions).toContainEqual(
            referAFriendActions.pendingActionFinished({ walletDescriptor }),
        );
        services.dispose();
    });

    it('never joins or refreshes using a hidden wallet alone', async () => {
        const { services, deviceId, actions, fetch, cipherKeyValue } = setup(false);

        await services.fetchReferralAccount({ deviceId });

        expect(await services.joinReferralProgram({ deviceId })).toMatchObject({ success: false });
        expect(actions).toEqual([]);
        expect(cipherKeyValue).not.toHaveBeenCalled();
        expect(fetch).not.toHaveBeenCalled();
        services.dispose();
    });

    it('uses the session key for refreshes until disposal when secure storage is unavailable', async () => {
        const { services, fetch, deviceId, actions, walletDescriptor, cipherKeyValue } = setup();
        const account: ActiveReferralAccount = {
            status: 'active',
            joinedAt: '2026-09-02',
            code: 'TEST',
            shareUrl: 'https://trezor.io/ref/TEST',
            redemptionCount: 0,
            redemptionPeriodResetsAt: null,
        };
        fetch.mockImplementation(url =>
            Promise.resolve(
                Response.json(String(url).endsWith('/vouchers') ? { vouchers: [] } : account),
            ),
        );

        await services.fetchReferralAccount({ deviceId });

        expect(actions).toEqual([]);

        expect(await services.joinReferralProgram({ deviceId })).toEqual(ok(undefined));

        const beforeRefresh = actions.length;

        await services.fetchReferralAccount({ deviceId });

        expect(cipherKeyValue).toHaveBeenCalledTimes(1);
        expect(actions.slice(beforeRefresh)).toContainEqual(
            referAFriendActions.accountLoaded({ walletDescriptor, account, vouchers: [] }),
        );

        services.dispose();
        fetch.mockClear();

        await services.fetchReferralAccount({ deviceId });

        expect(actions.at(-1)).toEqual(referAFriendActions.accountKeyMissing({ walletDescriptor }));
        expect(fetch).not.toHaveBeenCalled();
        expect(cipherKeyValue).toHaveBeenCalledTimes(1);
    });
});
