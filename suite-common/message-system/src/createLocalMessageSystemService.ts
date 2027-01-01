import {
    type MessageSystemService,
    createMessageSystemService,
    fetchRemoteConfigJws,
    getRemoteConfigUrl,
} from '@suite-common/message-system-core';
import { PollingController } from '@suite-common/suite-utils';
import { isCodesignBuild } from '@trezor/env-utils';

import { getMessageSystemPlatform } from './getMessageSystemPlatform';
import { verifyConfigJws } from './verifyConfigJws';
import { jws } from '../files/config.v1';

type CreateLocalMessageSystemServiceParams = { isMobile: boolean };

export const createLocalMessageSystemService = ({
    isMobile,
}: CreateLocalMessageSystemServiceParams): MessageSystemService =>
    createMessageSystemService({
        isMobile,
        now: () => Date.now(),
        getPlatform: getMessageSystemPlatform,
        schedule: (check, interval) => {
            const polling = new PollingController();
            polling.start(check, interval);

            return () => polling.stop();
        },
        fetchRemote: () => fetchRemoteConfigJws(getRemoteConfigUrl(isCodesignBuild())),
        verify: verifyConfigJws,
        bundled: jws,
    });
