import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import {
    type YieldPositionFlowType,
    getYieldVaultContractAddress,
    isYieldDepositAvailable,
} from '@suite-common/wallet-core';
import { useMessageSystemYield } from '@suite-native/earn';
import { useTranslate } from '@suite-native/intl';

export const useYieldVaultAvailability = (
    type: YieldPositionFlowType,
    vault: YieldDtoV2 | null,
) => {
    const { translate } = useTranslate();
    const message = useMessageSystemYield(type, {
        vaultContractAddress: vault && getYieldVaultContractAddress(vault),
    });

    if (type === 'deposit' && vault && !isYieldDepositAvailable(vault) && !message.isDisabled) {
        return {
            isDisabled: true,
            content: translate('earn.yieldDepositFlowScreen.paused'),
            variant: 'info' as const,
        };
    }

    return message;
};
