import type { Message } from '@suite-common/suite-types';

export const getKillswitchMessage = (featureMessages: readonly Message[]) =>
    featureMessages.find(message =>
        message.feature?.some(item => item.domain === 'killswitch' && item?.flag),
    );
