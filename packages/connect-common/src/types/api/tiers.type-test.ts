// Negative type tests: the public tier must not expose privileged or internal members.

import type { TrezorConnectInternal } from './internal';
import type { TrezorConnectPrivilegedMethods } from './privileged';
import type { TrezorConnectPrivilegedAPI, TrezorConnectPublicAPI } from '../../index';

type AssertNever<T extends never> = T;

type PublicApiKeys = keyof TrezorConnectPublicAPI<Record<string, any>>;

declare const publicApiHasNoPrivilegedMethods: AssertNever<
    Extract<PublicApiKeys, keyof TrezorConnectPrivilegedMethods>
>;
declare const publicApiHasNoInternalMembers: AssertNever<
    Extract<PublicApiKeys, keyof TrezorConnectInternal>
>;

// The privileged tier keeps both groups.
const privileged = (api: TrezorConnectPrivilegedAPI) => {
    const { on, off, removeAllListeners, uiResponse, updateConnectSettings, wipeDevice } = api;

    return { on, off, removeAllListeners, uiResponse, updateConnectSettings, wipeDevice };
};

void publicApiHasNoPrivilegedMethods;
void publicApiHasNoInternalMembers;
void privileged;
