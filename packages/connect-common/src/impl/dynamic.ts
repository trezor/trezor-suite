import { getSynchronize, isArrayMember, typedObjectValues } from '@trezor/utils';

import { connectPublicCallableMethods } from '../callableMethods';
import { ERRORS } from '../constants';
import type { SerializedError } from '../constants/errors';
import { parseManifest, parseVersion } from '../data/connectSettings';
import { type CallMethodAnyResponse, type CallMethodPayload, createErrorMessage } from '../events';
import type { ConnectDynamicSettings, ConnectImplSettings, TrezorConnectCore } from '../types';
import { type CancelParams } from '../utils/cancelParams';

type ImplType = 'core-in-suite-desktop' | 'core-in-suite-web';

export type ConnectImpl = TrezorConnectCore<ConnectImplSettings> & {
    /**
     * Called without awaiting, with the final error of a call that reached an implementation and
     * failed, after the fallback if there was one. It is called on every implementation, also on
     * those that did not handle the call. An error thrown by the hook is logged and ignored.
     */
    onCallFailed?(error: SerializedError): void;
};

type TrezorConnectDynamicParams = {
    implementations: Record<ImplType, ConnectImpl>;
};

/**
 * Implementation of TrezorConnect that can dynamically switch between different implementations.
 *
 */
export class TrezorConnectDynamic implements TrezorConnectCore<ConnectDynamicSettings> {
    private currentTarget: ImplType;
    private readonly implementations: Record<ImplType, ConnectImpl>;

    private coreMode?: ConnectDynamicSettings['coreMode'];
    private implSettings?: ConnectImplSettings;
    // A set instead of a counter, because init() and dispose() empty it while calls may still be
    // pending, and a counter would go below zero once those calls finish.
    private readonly pendingCalls = new Set<symbol>();
    private beforeCallSynchronize = getSynchronize();

    public constructor({ implementations }: TrezorConnectDynamicParams) {
        this.implementations = implementations;
        this.currentTarget = 'core-in-suite-desktop';
    }

    private getTarget() {
        return this.implementations[this.currentTarget];
    }

    private getTargetType() {
        return this.currentTarget;
    }

    private async switchTarget(target: ImplType) {
        if (this.currentTarget === target) {
            return;
        }

        if (!this.implSettings) {
            throw ERRORS.TypedError('Init_ManifestMissing');
        }

        // Switch only after the new target is initialized, so that calls made in the meantime,
        // and the whole switch if init fails, stay on the old target.
        const oldTarget = this.getTarget();
        try {
            await this.implementations[target].init(this.implSettings);
            this.currentTarget = target;
            await oldTarget.dispose();
        } catch {
            // Stay on the old target.
        }
    }

    public async init(settings: ConnectDynamicSettings) {
        this.coreMode = settings.coreMode;

        const manifest = parseManifest(settings.manifest);

        if (!manifest) {
            throw ERRORS.TypedError('Init_ManifestMissing');
        }

        // Save settings for later use
        this.implSettings = {
            manifest,
            env: settings.env,
            debug: settings.debug,
            version: parseVersion(settings.version),
            enabledNetworks: settings.enabledNetworks,
            requestedPermissions: settings.requestedPermissions,
        };

        this.currentTarget = this.getInitTarget();
        this.pendingCalls.clear();

        // Initialize the target
        try {
            return await this.getTarget().init(this.implSettings);
        } catch (error) {
            // Handle error by switching to other implementation if available as defined in `handleErrorFallback`.
            if (await this.handleErrorFallback(error.code)) {
                return;
            }

            throw error;
        }
    }

    public async call(params: CallMethodPayload) {
        if (!isArrayMember(params.method, connectPublicCallableMethods)) {
            return Promise.resolve(
                createErrorMessage(
                    ERRORS.TypedError(
                        'Method_InvalidPackage',
                        `'${params.method}' is not part of TrezorConnect public API`,
                    ),
                ),
            );
        }

        let response: Awaited<CallMethodAnyResponse>;
        // Edge case - if there are simultaneous calls, we only want to call `handleBeforeCall` once
        const pendingCall = Symbol();
        const isFirstPendingCall = this.pendingCalls.size === 0;
        this.pendingCalls.add(pendingCall);
        try {
            // The other calls wait here too, so that they keep their order and none of them
            // reaches the old target while the first one is switching it.
            await this.beforeCallSynchronize(async () => {
                if (isFirstPendingCall) {
                    await this.handleBeforeCall();
                }
            });
            response = await this.getTarget().call(params);
            if (!response.success && (await this.handleErrorFallback(response.error.code))) {
                response = await this.getTarget().call(params);
            }
        } catch (error) {
            // Don't throw but return error payload
            response = createErrorMessage(error);
        } finally {
            this.pendingCalls.delete(pendingCall);
        }

        if (!response.success) {
            const { error } = response;
            typedObjectValues(this.implementations).forEach(impl => {
                try {
                    impl.onCallFailed?.(error);
                } catch (hookError) {
                    // The hook is a side effect, so it must not turn the error payload into
                    // a rejection.
                    console.warn('onCallFailed failed', hookError);
                }
            });
        }

        return response;
    }

    public cancel(params?: CancelParams) {
        return this.getTarget().cancel(params);
    }

    public dispose() {
        this.pendingCalls.clear();

        return this.getTarget().dispose();
    }

    private getInitTarget() {
        const { coreMode } = this;

        if (coreMode === 'suite-desktop') {
            return 'core-in-suite-desktop';
        } else if (coreMode === 'suite-web') {
            return 'core-in-suite-web';
        } else {
            if (coreMode && coreMode !== 'auto') {
                console.warn(`Invalid coreMode: ${coreMode}`);
            }

            // TODO for webextension, default was previously core-in-suite-web
            return 'core-in-suite-desktop';
        }
    }

    private async handleBeforeCall() {
        const { coreMode } = this;

        // Always try if desktop is available again
        if (coreMode === 'suite-desktop' || coreMode === 'auto' || coreMode === undefined) {
            await this.switchTarget('core-in-suite-desktop');
        }
    }

    private async handleErrorFallback(errorCode: string) {
        // Handle desktop errors
        if (
            this.getTargetType() === 'core-in-suite-desktop' &&
            // TODO for webextension, Method_Unsupported wasn't here
            (errorCode === 'Desktop_ConnectionMissing' || errorCode === 'Method_Unsupported')
        ) {
            await this.switchTarget('core-in-suite-web');

            return true;
        }

        return false;
    }
}
