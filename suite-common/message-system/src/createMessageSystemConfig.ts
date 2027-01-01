import {
    type MessageClient,
    createMessageSystemService,
    fetchRemoteConfigJws,
    getRemoteConfigUrl,
    verifyConfigJws,
} from '@suite-common/message-system-core';
import { verifyJws } from '@suite-common/suite-utils';
import { isCodesignBuild } from '@trezor/env-utils';

import { getMessageSystemPlatform } from './getMessageSystemPlatform';
import { jws } from '../files/config.v1';

export type MessageSystemConfigDep = { messageSystemConfig: MessageClient };

export const createMessageSystemConfig = (isMobile: boolean): MessageClient => {
    const service = createMessageSystemService({
        isMobile,
        now: () => Date.now(),
        bundled: jws,
        getPlatform: getMessageSystemPlatform,
        verify: value => verifyConfigJws(value, verifyJws),
        fetchRemote: () => fetchRemoteConfigJws(getRemoteConfigUrl(isCodesignBuild()), fetch),
        schedule: (check, interval) => {
            const timer = setInterval(check, interval);

            return () => clearInterval(timer);
        },
        // Web and native persist snapshots through their existing storage adapters.
        save: () => {},
    });

    return {
        context: service.context,
        intent: service.intent,
        connect: async (seed, receive) => {
            service.subscribe(receive);
            await service.start(seed);
        },
    };
};
