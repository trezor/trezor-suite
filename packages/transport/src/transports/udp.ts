import { AbstractApiTransport, type AbstractTransportParams } from '@trezor/transport-common';

import { UdpApi } from '../api/udp';

export class UdpTransport extends AbstractApiTransport {
    public name = 'UdpTransport' as const;

    constructor(params: AbstractTransportParams) {
        const { logger, debugLink, ...rest } = params;

        super({
            api: new UdpApi({ logger, debugLink }),
            logger,
            ...rest,
        });
    }
}
