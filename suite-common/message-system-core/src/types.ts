import type { CountryCode } from '@suite-common/geolocation';
import type { Category } from '@suite-common/suite-types';
import type { DeviceThpState, TransportInfo } from '@trezor/connect';
import type { Environment } from '@trezor/env-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';

export type MessageSystemSettings = {
    tor: boolean;
    enabledNetworks: NetworkSymbol[];
};

/**
 * Facts about the running build and operating system that message system conditions can target.
 * They are passed in rather than read from the ambient environment, because the Electron main
 * process has no `window` to read the OS and browser facts from.
 */
export type MessageSystemPlatform = {
    suiteEnvironment: Environment;
    suiteVersion: string;
    commitHash: string | undefined;
    osName: string;
    osVersion: string | undefined;
    browserName: string;
    browserVersion: string;
};

export type DeviceFacts =
    | { hasFeatures: false }
    | {
          hasFeatures: true;
          model: string;
          vendor: string | undefined;
          firmware: string;
          bootloader: string;
          revision: string;
          variant: string | undefined;
          thpProperties: DeviceThpState['properties'];
      };

export type ConditionEvaluationParams = {
    getPlatform: () => MessageSystemPlatform;
    settings: MessageSystemSettings;
    transports?: TransportInfo[];
    device?: DeviceFacts;
    countryCode: CountryCode | null;
};

export type ValidMessages = {
    [key in Category]: string[];
};
