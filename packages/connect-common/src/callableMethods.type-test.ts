import type {
    connectCallableMethods,
    connectPopupMethods,
    connectPrivilegedMethods,
} from './callableMethods';
import type { TrezorConnectCallable } from './types/api/callable';
import type { TrezorConnectPopup } from './types/api/popup';
import type { TrezorConnectPrivileged } from './types/api/privileged';

type AssertNever<T extends never> = T;

type PrivilegedKey = keyof TrezorConnectPrivileged;
type PrivilegedItem = (typeof connectPrivilegedMethods)[number];
export type PrivilegedMissingGuard = AssertNever<Exclude<PrivilegedKey, PrivilegedItem>>;
export type PrivilegedExtraGuard = AssertNever<Exclude<PrivilegedItem, PrivilegedKey>>;

type PopupKey = keyof TrezorConnectPopup;
type PopupItem = (typeof connectPopupMethods)[number];
export type PopupMissingGuard = AssertNever<Exclude<PopupKey, PopupItem>>;
export type PopupExtraGuard = AssertNever<Exclude<PopupItem, PopupKey>>;

type CallableKey = keyof TrezorConnectCallable;
type CallableItem = (typeof connectCallableMethods)[number];
export type CallableMissingGuard = AssertNever<Exclude<CallableKey, CallableItem>>;
export type CallableExtraGuard = AssertNever<Exclude<CallableItem, CallableKey>>;
