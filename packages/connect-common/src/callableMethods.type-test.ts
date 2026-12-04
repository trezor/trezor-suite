import type { connectPrivilegedMethods, connectPublicCallableMethods } from './callableMethods';
import type { CallMethodKeys } from './events/call';
import type { TrezorConnectPrivilegedMethods } from './types/api/privileged';

type AssertNever<T extends never> = T;

type PrivilegedKey = keyof TrezorConnectPrivilegedMethods;
type PrivilegedItem = (typeof connectPrivilegedMethods)[number];
export type PrivilegedMissingGuard = AssertNever<Exclude<PrivilegedKey, PrivilegedItem>>;
export type PrivilegedExtraGuard = AssertNever<Exclude<PrivilegedItem, PrivilegedKey>>;

type PublicKey = Exclude<CallMethodKeys, keyof TrezorConnectPrivilegedMethods>;
type PublicItem = (typeof connectPublicCallableMethods)[number];
export type PublicMissingGuard = AssertNever<Exclude<PublicKey, PublicItem>>;
export type PublicExtraGuard = AssertNever<Exclude<PublicItem, PublicKey>>;
