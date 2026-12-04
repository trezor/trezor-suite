import type {
    TrezorConnectCallable,
    TrezorConnectCoreMethods,
    TrezorConnectHostMethods,
} from './callable';
import type { TrezorConnectInternal } from './internal';
import type {
    CallMethodKeys,
    CallMethodParams,
    CoreMethodKeys,
    HostMethodKeys,
} from '../../events/call';
import type { ConnectSettings, Manifest } from '../settings';

export type { TrezorConnectCallable, TrezorConnectCoreMethods };

export interface TrezorConnectCore<
    InitSettings extends Record<string, any>,
    Method extends CallMethodKeys = CallMethodKeys,
> {
    init(settings: InitSettings & { manifest: Manifest }): Promise<void>;
    call(params: CallMethodParams<Method>): Promise<any>;
    cancel(params?: string | { reason?: string; callId?: string }): void;
    dispose(): void;
}

export type TrezorConnectPublicAPI<InitSettings extends Record<string, any>> = TrezorConnectCore<
    InitSettings,
    HostMethodKeys
> &
    TrezorConnectHostMethods;

export type TrezorConnectPrivilegedAPI = TrezorConnectCore<ConnectSettings, CoreMethodKeys> &
    TrezorConnectInternal &
    TrezorConnectCoreMethods;
