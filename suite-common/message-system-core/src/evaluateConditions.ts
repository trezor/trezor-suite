import * as semver from 'semver';

import type { CountryCode } from '@suite-common/geolocation';
import type {
    Condition,
    Device,
    Duration,
    Environment,
    Message,
    MessageSystem,
    Settings,
    Transport,
    TrezorDevice,
    TrezorHostProtocolTHPProperties,
    Version,
} from '@suite-common/suite-types';
import type { TransportInfo } from '@trezor/connect';
import {
    getBootloaderVersion,
    getFirmwareRevision,
    getFirmwareVersion,
} from '@trezor/device-utils';
import type { Environment as EnvironmentType } from '@trezor/env-utils';

import type { ConditionEvaluationParams, MessageSystemSettings } from './types';

/**
 * Creates a version range by chaining single versions using '||' delimiter.
 * Optimized for 'satisfies' function from 'semver' library.
 * @param {Version} versions
 * @returns {string | null}
 */
export const createVersionRange = (versions: Version | undefined): string | null => {
    // if version range is 'null' then the 'satisfies' always returns false
    if (versions === undefined || versions === '!') {
        return null;
    }

    if (typeof versions === 'string') {
        return versions;
    }

    return versions.join(' || ');
};

const transformVersionToSemverFormat = (version: string | undefined): string =>
    semver.valid(semver.coerce(version)) || '';

export const isDurationCompatible = (durationCondition: Duration, currentDate: number): boolean => {
    const from = Date.parse(durationCondition.from);
    const to = Date.parse(durationCondition.to);

    return from <= currentDate && currentDate <= to;
};

export const isVersionCompatible = (
    condition: { [key: string]: Version | undefined },
    type: string,
    version: string,
): boolean => {
    const conditionVersion = createVersionRange(condition[type]);

    if (conditionVersion === null) {
        return false;
    }

    return semver.satisfies(version, conditionVersion);
};

export const areSettingsCompatible = (
    settingsCondition: Settings[],
    currentSettings: MessageSystemSettings,
): boolean => {
    const settings: {
        [key: string]: any;
    } = currentSettings.enabledNetworks.reduce((o, key) => Object.assign(o, { [key]: true }), {
        tor: currentSettings.tor,
    });

    return settingsCondition.some(settingCondition =>
        Object.entries(settingCondition).every(
            ([key, value]: [string, boolean | unknown]) =>
                settings[key] === value || (!value && settings[key] === undefined),
        ),
    );
};

export const isTransportCompatible = (
    transportCondition: Transport,
    transports: Pick<TransportInfo, 'type' | 'version'>[],
): boolean =>
    transports
        .flatMap(t => {
            if (!t.type || !t.version) return [];
            // transport names were changed in https://github.com/trezor/trezor-suite/pull/7411
            // to avoid breaking changes with v1 messaging system schema, we introduce this translation
            if (t.type === 'BridgeTransport') return [{ type: 'bridge', version: t.version }, t];
            if (t.type === 'WebUsbTransport')
                return [{ type: 'webusbplugin', version: t.version }, t];

            return [t];
        })
        .some(({ type, version }) => isVersionCompatible(transportCondition, type, version));

const isThpPropertiesCompatible = (
    condition?: TrezorHostProtocolTHPProperties,
    device?: DeviceFacts['properties'],
) => {
    if (!condition) return true;

    if (!device) return false;

    if (
        condition.internalModel &&
        device.internal_model?.toLowerCase() !== condition.internalModel.toLowerCase()
    ) {
        return false;
    }

    if (condition.modelVariant !== undefined && device.model_variant !== condition.modelVariant) {
        return false;
    }

    if (
        condition.protocolVersionMajor !== undefined &&
        device.protocol_version_major !== condition.protocolVersionMajor
    ) {
        return false;
    }

    if (
        condition.protocolVersionMinor !== undefined &&
        device.protocol_version_minor !== condition.protocolVersionMinor
    ) {
        return false;
    }

    if (condition.pairingMethods?.length) {
        if (!device.pairing_methods?.length) return false;

        if (!condition.pairingMethods.every(method => device.pairing_methods.includes(method))) {
            return false;
        }
    }

    return true;
};

export const getDeviceFacts = (device?: TrezorDevice) => {
    if (!device) return undefined;
    const properties = device.thp?.properties;

    return {
        firmware: getFirmwareVersion(device),
        bootloader: getBootloaderVersion(device),
        revision: getFirmwareRevision(device),
        variant: device.firmwareType,
        model: device.features?.internal_model,
        vendor: device.features?.vendor,
        properties: properties && {
            internal_model: properties.internal_model,
            model_variant: properties.model_variant,
            protocol_version_major: properties.protocol_version_major,
            protocol_version_minor: properties.protocol_version_minor,
            pairing_methods: properties.pairing_methods,
        },
    };
};
export type DeviceFacts = NonNullable<ReturnType<typeof getDeviceFacts>>;

export const isDeviceCompatible = (deviceConditions: Device[], device?: DeviceFacts): boolean => {
    if (!deviceConditions.length) return !device;
    if (!device?.model) return false;
    const {
        firmware: deviceFwVersion,
        bootloader: deviceBootloaderVersion,
        revision: deviceFwRevision,
        variant: deviceFwType,
    } = device;
    const deviceInternalModel = device.model.toLowerCase();
    const deviceVendor = device.vendor?.toLowerCase();

    return deviceConditions.some(deviceCondition => {
        const {
            model: modelCondition,
            vendor: vendorCondition,
            firmwareRevision: firmwareRevisionCondition,
            firmware: firmwareCondition,
            bootloader: bootloaderCondition,
            variant: variantCondition,
            thpProperties: thpPropertiesCondition,
        } = deviceCondition;

        // createVersionRange returns null for '!' / undefined, which by design must not match
        // (see isVersionCompatible for the same handling).
        const firmwareRange = createVersionRange(firmwareCondition);
        const bootloaderRange = createVersionRange(bootloaderCondition);

        return (
            modelCondition.toLowerCase() === deviceInternalModel &&
            (vendorCondition.toLowerCase() === deviceVendor || vendorCondition === '*') &&
            (variantCondition.toLowerCase() === deviceFwType || variantCondition === '*') &&
            (firmwareRevisionCondition.toLowerCase() === deviceFwRevision.toLowerCase() ||
                firmwareRevisionCondition === '*') &&
            ((firmwareRange !== null && semver.satisfies(deviceFwVersion, firmwareRange)) ||
                firmwareCondition === '*') &&
            ((bootloaderRange !== null &&
                semver.satisfies(deviceBootloaderVersion, bootloaderRange)) ||
                bootloaderCondition === '*') &&
            isThpPropertiesCompatible(thpPropertiesCondition, device.properties)
        );
    });
};

export const isEnvironmentCompatible = (
    environmentCondition: Environment,
    environment: EnvironmentType,
    suiteVersion: string,
    commitHash: string | undefined,
) => {
    const { revision, desktop, web, mobile } = environmentCondition;

    return (
        isVersionCompatible({ desktop, web, mobile }, environment, suiteVersion) &&
        (revision === commitHash || revision === '*' || revision === undefined)
    );
};

export const isCountryCodeCompatible = (
    allowedCountryCodes: CountryCode[],
    userCountryCode: CountryCode,
): boolean => {
    if (!allowedCountryCodes.length) {
        return true;
    }

    return allowedCountryCodes.some(
        location => location.toUpperCase() === userCountryCode.toUpperCase(),
    );
};

export const validateConditions = (condition: Condition, params: ConditionEvaluationParams) => {
    const { device, transports = [], settings, countryCode, getPlatform } = params;
    const platform = getPlatform();

    const currentOsVersion = transformVersionToSemverFormat(platform.osVersion);
    const currentBrowserVersion = transformVersionToSemverFormat(platform.browserVersion);
    const suiteVersion = transformVersionToSemverFormat(platform.suiteVersion);

    const {
        duration: durationCondition,
        environment: environmentCondition,
        os: osCondition,
        browser: browserCondition,
        transport: transportCondition,
        settings: settingsCondition,
        devices: deviceCondition,
        countryCodes: countryCodeCondition,
    } = condition;

    // No renderer means the device and preferences are unknown. In particular, devices: []
    // requires an observed absence of a device.
    if (
        !params.hasContext &&
        (deviceCondition || settingsCondition || transportCondition || countryCodeCondition)
    )
        return false;

    if (durationCondition && !isDurationCompatible(durationCondition, params.now)) {
        return false;
    }

    if (
        environmentCondition &&
        !isEnvironmentCompatible(
            environmentCondition,
            platform.suiteEnvironment,
            suiteVersion,
            platform.commitHash,
        )
    ) {
        return false;
    }

    if (osCondition && !isVersionCompatible(osCondition, platform.osName, currentOsVersion)) {
        return false;
    }

    if (
        platform.suiteEnvironment === 'web' &&
        browserCondition &&
        !isVersionCompatible(browserCondition, platform.browserName, currentBrowserVersion)
    ) {
        return false;
    }

    if (settingsCondition && !areSettingsCompatible(settingsCondition, settings)) {
        return false;
    }

    if (transportCondition && !isTransportCompatible(transportCondition, transports)) {
        return false;
    }

    if (deviceCondition && !isDeviceCompatible(deviceCondition, device)) {
        return false;
    }

    if (
        countryCodeCondition &&
        (!countryCode || !isCountryCodeCompatible(countryCodeCondition, countryCode))
    ) {
        return false;
    }

    return true;
};

export const getValidMessages = (
    config: MessageSystem | null,
    params: ConditionEvaluationParams,
): Message[] => {
    if (!config) {
        return [];
    }

    return config.actions
        .filter(
            action =>
                !action.conditions.length ||
                action.conditions.some(condition => validateConditions(condition, params)),
        )
        .map(action => action.message);
};

export const getValidExperimentIds = (
    config: MessageSystem | null,
    params: ConditionEvaluationParams,
): string[] => {
    if (!config?.experiments) {
        return [];
    }

    return config.experiments
        .filter(
            experiment =>
                !experiment.conditions.length ||
                experiment.conditions.some(condition => validateConditions(condition, params)),
        )
        .map(experiment => experiment?.experiment?.id);
};
