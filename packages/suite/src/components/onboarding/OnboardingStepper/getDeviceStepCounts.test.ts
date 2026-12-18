import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { DeviceModelInternal } from '@trezor/device-utils';

import { getDeviceStepCounts } from './getDeviceStepCounts';

describe(getDeviceStepCounts.name, () => {
    const settings = {
        onboardingPath: [],
        isDeviceAuthenticityCheckEnabled: true,
        isUnlockedBootloaderAllowed: false,
    };

    it('counts the Safe 5 tutorial before first install and after installing supported firmware', () => {
        const internal_model = DeviceModelInternal.T3T1;
        const before = mockSuiteDevice(
            { mode: 'bootloader', firmware: 'none' },
            {
                internal_model,
                firmware_present: false,
                fw_major: null,
                fw_minor: null,
                fw_patch: null,
            },
        );
        const after = mockSuiteDevice(
            { mode: 'initialize' },
            {
                internal_model,
                initialized: false,
                major_version: 2,
                minor_version: 8,
                patch_version: 0,
            },
        );

        for (const device of [before, after]) {
            expect(getDeviceStepCounts({ ...settings, device, activeStepId: 'firmware' })).toEqual({
                availableSteps: 4,
                reachedSteps: 2,
            });
        }
    });

    it('excludes the tutorial on a Safe 5 running older firmware', () => {
        const device = mockSuiteDevice(
            {},
            {
                internal_model: DeviceModelInternal.T3T1,
                major_version: 2,
                minor_version: 7,
                patch_version: 0,
            },
        );

        expect(
            getDeviceStepCounts({ ...settings, device, activeStepId: 'authenticate-device' }),
        ).toEqual({
            availableSteps: 3,
            reachedSteps: 3,
        });
    });

    it('skips a disabled authenticity check when counting steps through the tutorial', () => {
        const device = mockSuiteDevice({}, { internal_model: DeviceModelInternal.T3B1 });

        expect(
            getDeviceStepCounts({
                ...settings,
                device,
                activeStepId: 'tutorial',
                isDeviceAuthenticityCheckEnabled: false,
            }),
        ).toEqual({ availableSteps: 3, reachedSteps: 3 });
    });
});
