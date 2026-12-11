import { type PermissionRequest } from '@trezor/connect-common';
import { WardDisplayAddress as WardDisplayAddressSchema } from '@trezor/connect-common/src/types/api/ward/wardDisplayAddress';
import { Assert } from '@trezor/schema-utils';

import type { MethodMessage } from '../../core/AbstractMethod';
import { AbstractMethod } from '../../core/AbstractMethod';
import { withWarddSession } from '../../ward/warddSession';

/**
 * `DisplayAddress` with the device's WARD pulls answered: from the given wardd, after syncing the
 * session through it, or with the empty ack when there is none. Showing an address must not depend
 * on wardd, so a failed sync only costs the label its currency. It does depend on the device:
 * DisplayAddress is experimental, so a device with experimental features off refuses it and the
 * call fails.
 */
export default class WardDisplayAddress extends AbstractMethod<
    'wardDisplayAddress',
    WardDisplayAddressSchema
> {
    constructor(message: MethodMessage<'wardDisplayAddress'>) {
        const { payload } = message;

        Assert(WardDisplayAddressSchema, payload);

        super(message, {
            address: payload.address,
            app_id: payload.app_id,
            title: payload.title,
            subtitle: payload.subtitle,
            chunkify: payload.chunkify,
            case_sensitive: payload.case_sensitive,
            wardd: payload.wardd,
        });
    }

    // `management`, as the rest of WARD. Fetching the Evolu node for wardd is what `evoluGetNode`
    // asks `read_xpub` for, so it is asked for here too when it happens.
    get requiredPermissions(): PermissionRequest[] {
        return this.params.wardd?.proof_of_delegated_identity
            ? [{ permission: 'management' }, { permission: 'read_xpub' }]
            : [{ permission: 'management' }];
    }

    get info() {
        return 'Ward display address';
    }

    async run() {
        const cmd = this.getDevice().getCommands();
        const { wardd, ...display } = this.params;

        const response = await withWarddSession(cmd, { wardd, failOpen: true }, () =>
            cmd.typedCall('DisplayAddress', 'Success', display),
        );

        return response.message;
    }
}
