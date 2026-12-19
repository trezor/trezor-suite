import * as ERRORS from '@trezor/connect-common/src/constants/errors';
import { LOGGER_TOPICS, type LoggerTopic } from '@trezor/connect-common/src/constants/loggerTopics';
import {
    CORE_CALL,
    type CallMethodAnyResponse,
    type CallMethodPayload,
    createErrorMessage,
} from '@trezor/connect-common/src/events';
import type { ConnectImpl } from '@trezor/connect-common/src/impl/dynamic';
import type { ConnectImplSettings } from '@trezor/connect-common/src/types/settings';
import {
    type CancelParams,
    createCoreCallCancelMessage,
    normalizeCancelParams,
} from '@trezor/connect-common/src/utils/cancelParams';
import { initLog } from '@trezor/connect-common/src/utils/debug';
import { type Log } from '@trezor/logger';

import { getEnv } from '../connectSettings';
import { getSuiteWebUrl } from './getSuiteWebUrl';
import { BootstrapError } from '../bootstrap/bootstrap-errors';
import { type Popup } from '../popup/abstract';
import { WebPopup } from '../popup/web';
import {
    WebExtensionPopup,
    canSuiteWebReplyToExtension,
    openSuiteWebErrorTab,
} from '../popup/webextension';

type CoreInSuiteWebOptions = {
    loggerTopic?: LoggerTopic;
};

/**
 * Base class for CoreInPopup methods for TrezorConnect factory.
 * This implementation is directly used here in connect-web, but it is also extended in connect-webextension.
 * Pass `loggerTopic` when composing it from another package so its logs carry that package's topic.
 */
export class CoreInSuiteWeb implements ConnectImpl {
    private _popupManager?: Popup;
    private isUnreachableFromExtension = false;

    protected logger: Log;

    public constructor({ loggerTopic = LOGGER_TOPICS.WEB }: CoreInSuiteWebOptions = {}) {
        this.logger = initLog(loggerTopic);
    }

    public dispose() {
        return Promise.resolve(undefined);
    }

    public cancel(params?: CancelParams) {
        const { reason, callId } = normalizeCancelParams(params);
        this.logger.debug('cancel', reason, callId);

        // Flush any pending outgoing messages so that the cancel is not
        // delayed behind queued sends (relevant for the webextension
        // channel whose sendChain serialises chrome.tabs.update calls).
        this._popupManager?.channel?.clearPendingSends();
        this._popupManager?.channel?.postMessage(createCoreCallCancelMessage(params), {
            usePromise: false,
        });
    }

    public init({
        env,
        manifest,
        version,
        debug,
        requestedPermissions,
    }: ConnectImplSettings): Promise<void> {
        this.logger.enable(!!debug);

        if (!this._popupManager) {
            const resolvedEnv = env ?? getEnv();
            const params = {
                manifest,
                version,
                requestedPermissions,
                popupSrc: this.getSuiteUrl(),
                logger: this.logger,
            };

            switch (resolvedEnv) {
                case 'webextension':
                    if (!canSuiteWebReplyToExtension()) {
                        // Rejecting keeps TrezorConnectDynamic on Suite desktop, so the caller gets
                        // Desktop_ConnectionMissing instead of a Suite Web tab that never answers.
                        this.isUnreachableFromExtension = true;

                        return Promise.reject(
                            ERRORS.TypedError('Handshake_Error', BootstrapError.ENV_NOT_SUPPORTED),
                        );
                    }
                    this._popupManager = new WebExtensionPopup(params);
                    break;
                case 'web':
                    this._popupManager = new WebPopup(params);
                    break;
                default:
                    // 'node', 'electron', 'react-native' are not supported in connect-web, but we want to log it if it happens
                    this.logger.error('Unsupported environment for connect-web:', resolvedEnv);
                    break;
            }
        }

        this.logger.debug('initiated');

        return Promise.resolve();
    }

    private getSuiteUrl() {
        if (typeof __SUITE_WEB_URL__ !== 'undefined' && __SUITE_WEB_URL__) {
            return `${__SUITE_WEB_URL__}/connect-popup`;
        }

        if (typeof window !== 'undefined') {
            return getSuiteWebUrl(window.location.href, window.location.origin);
        }

        return 'https://suite.trezor.io/web/connect-popup';
    }

    public onCallFailed(error: ERRORS.SerializedError) {
        // Suite desktop is the only option here, so tell the user to start it. The tab opens
        // only for a failed call, because init also runs at extension start.
        if (this.isUnreachableFromExtension && error.code === 'Desktop_ConnectionMissing') {
            openSuiteWebErrorTab(this.getSuiteUrl(), BootstrapError.ENV_NOT_SUPPORTED);
        }
    }

    /**
     * 1. opens popup
     * 2. sends request to popup where the request is handled by core
     * 3. returns response
     */
    public async call(params: CallMethodPayload): Promise<CallMethodAnyResponse> {
        this.logger.debug('call', params);

        if (!this._popupManager) {
            return createErrorMessage(ERRORS.TypedError('Init_NotInitialized'));
        }
        try {
            this.logger.debug('call - awaiting popupManger.focusOrCreate()');

            await this._popupManager.focusOrCreate();
            this.logger.debug('call - popupManager.request() resolved');

            await this._popupManager.channel.init();
            this.logger.debug('call - popupManager.channel.init() resolved');
            await this._popupManager.handshakePromise?.promise;

            this.logger.debug('call - sending iframe.call');

            // post message to core in popup
            const response = await this._popupManager.channel.postMessage({
                type: CORE_CALL,
                payload: params,
            });
            this.logger.debug('call: response: ', response);

            if (!response?.payload) {
                throw ERRORS.TypedError('Method_NoResponse');
            }
            if (response.payload.error?.code) {
                throw response.payload.error;
            }

            return {
                success: response.payload.success,
                payload: response.payload.payload,
                device: response.payload.device,
            };
        } catch (error) {
            this.logger.error('call: error', error);

            return createErrorMessage(error);
        }
    }
}
