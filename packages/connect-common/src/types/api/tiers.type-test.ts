// Negative type tests: the public tier must not expose privileged or internal members, and the
// privileged tier, served by Connect core, the methods Trezor Suite serves to hosts by itself.

import type { TrezorConnectInternal } from './internal';
import type { TrezorConnectPopupMethods } from './popup';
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
declare const privilegedApiHasNoPopupMethods: AssertNever<
    Extract<keyof TrezorConnectPrivilegedAPI, keyof TrezorConnectPopupMethods>
>;

// The privileged tier keeps both groups.
const privileged = (api: TrezorConnectPrivilegedAPI) => {
    const { on, off, removeAllListeners, uiResponse, updateConnectSettings, wipeDevice } = api;

    return { on, off, removeAllListeners, uiResponse, updateConnectSettings, wipeDevice };
};

void publicApiHasNoPrivilegedMethods;
void publicApiHasNoInternalMembers;
void privilegedApiHasNoPopupMethods;
void privileged;
