import type { WardProvider } from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import type { Logger } from '@trezor/logger';

/**
 * The provider Core registers when the host supplied none.
 *
 * A device that pulls mid-call is waiting on the wire, so "no provider" cannot be answered
 * with silence: the stub fails the pull immediately, which surfaces the missing registration
 * as an error on the call instead of a stalled device. It is also the seam a real provider
 * replaces -- nothing else in connect needs to change when it does.
 */
export const createWardProviderStub = (logger: Logger): WardProvider => ({
    serveEntry: () => {
        // The request's entry_key is a keyed WARD path, which the device-call log redacts too.
        logger.debug('ward provider stub: WardEntryRequest');

        throw ERRORS.TypedError('Runtime', 'wardProvider.serveEntry is not implemented');
    },
});
