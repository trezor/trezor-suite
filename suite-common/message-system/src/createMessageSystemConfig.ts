import {
    fetchRemoteConfigJws,
    getConfigCheckInterval,
    getRemoteConfigUrl,
} from '@suite-common/message-system-core';
import { PollingController } from '@suite-common/suite-utils';
import { isCodesignBuild, isNative } from '@trezor/env-utils';

/** @serviceContract */
export type MessageSystemConfig = {
    fetchRemoteJws: () => Promise<string>;
    restartPolling: (check: () => Promise<void>) => Promise<void>;
};

export type MessageSystemConfigDep = { messageSystemConfig: MessageSystemConfig };

export const createMessageSystemConfig = (): MessageSystemConfig => {
    const polling = new PollingController();

    return {
        fetchRemoteJws: () => fetchRemoteConfigJws(getRemoteConfigUrl(isCodesignBuild())),
        restartPolling: check => polling.restart(check, getConfigCheckInterval(isNative())),
    };
};
