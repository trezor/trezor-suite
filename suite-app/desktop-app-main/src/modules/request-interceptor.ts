/**
 * Request Interceptor
 * This module intercepts requests from Electron Main process (direct network requests from nodejs) and
 * lets request-manager interceptor knows if Tor is enabled (whether it has to use Tor or not).
 *
 * Differences from request-filter module is that it intercepts all requests from Electron Main process (nodejs),
 * whereas request-filter logs and filters allowed requests from electron renderer process.
 */
import { TorStatus } from '@suite/tor-types';
import { isDevEnv } from '@suite-common/suite-utils';
import { type InterceptedEvent, createInterceptor } from '@trezor/request-manager';
import { exhaustive } from '@trezor/type-utils';

import { allowedDomains, localhostDomains } from '../config';
import type { ModuleInit } from './module';
import { getLocalWarddSocket, getProcessLocalWarddParams } from '../libs/local-wardd';
import { hasSwitch } from '../libs/process-switches';
import {
    validateWhitelistedHostname,
    validateWhitelistedHostnames,
} from '../libs/validateWhitelistedHostname';

export const SERVICE_NAME = 'request-interceptor';

/**
 * Main reason for this whitelist is to mitigate potential dependency attack,
 * where malicious dependency could send requests and potentially spy on the user, etc...
 */
const mainThreadAllowedDomain = {
    general: [...allowedDomains],
    customBackends: {} as Record<string, string[]>,
};

/**
 * This module handles request interception for the electron Main thread.
 *
 * Please note that the `interceptor` from ModuleInit api is for the Renderer process, so we don't use it here.
 */
export const init: ModuleInit = ({ mainWindowProxy, store, mainThreadEmitter, logger }) => {
    // The interceptor checks an IPC connect's path like a host name, and wardd is local, so the
    // exact socket main's Connect uses is allowed in offline mode too.
    const localWarddSocket = getLocalWarddSocket(getProcessLocalWarddParams());

    const requestInterceptorEventHandler = (event: InterceptedEvent): void => {
        switch (event.type) {
            case 'INTERCEPTED_REQUEST': {
                // A connect to wardd has its socket path as details, which can name the user's home.
                const details =
                    event.details === localWarddSocket ? 'local wardd socket' : event.details;
                logger.debug(SERVICE_NAME, `${event.method} - ${details}`);

                return;
            }

            case 'INTERCEPTED_RESPONSE':
                logger.debug(
                    SERVICE_NAME,
                    `request to ${event.host} took ${event.time}ms and responded with status code ${event.statusCode}`,
                );

                return;

            case 'NETWORK_MISBEHAVING':
                logger.debug(SERVICE_NAME, 'networks is misbehaving');
                mainWindowProxy.getInstance()?.webContents.send('tor/status', {
                    type: TorStatus.Slow,
                });

                return;

            case 'CIRCUIT_MISBEHAVING':
                mainThreadEmitter.emit('module/reset-tor-circuits', event);

                return;

            case 'INTERCEPTED_HEADERS':
            case 'ERROR':
                return;

            case 'SET_WHITELISTED_DOMAINS_FOR_CUSTOM_BACKENDS': {
                mainThreadAllowedDomain.customBackends[event.coin] = validateWhitelistedHostnames({
                    hostnames: event.domains,
                    warn: message => logger.warn(SERVICE_NAME, message),
                });

                return;
            }

            case 'ADD_WHITELISTED_DOMAIN': {
                const validatedHostname = validateWhitelistedHostname({
                    hostname: event.domain,
                    warn: message => logger.warn(SERVICE_NAME, message),
                });

                if (validatedHostname !== undefined) {
                    mainThreadAllowedDomain.general.push(validatedHostname);
                }

                return;
            }

            default:
                return exhaustive(event);
        }
    };

    // handle event sent from modules/coinjoin (background thread)
    mainThreadEmitter.on('module/request-interceptor', requestInterceptorEventHandler);

    // Allow only the configured list of domains (static config), plus custom backends (variable config by user).
    // In offline mode, block all requests from Electron Main process (except localhost and wardd).
    const getWhitelistedDomains = () => {
        if (hasSwitch('offline-mode')) return [...localhostDomains, localWarddSocket];

        return [
            ...mainThreadAllowedDomain.general,
            ...Object.values(mainThreadAllowedDomain.customBackends).flat(),
            localWarddSocket,
        ];
    };

    createInterceptor({
        handler: requestInterceptorEventHandler,
        getTorSettings: () => store.getTorSettings(),
        allowTorBypass: isDevEnv,
        notRequiredTorDomainsList: ['127.0.0.1', 'localhost', '.sldev.cz'],
        getWhitelistedDomains,
    });
};
