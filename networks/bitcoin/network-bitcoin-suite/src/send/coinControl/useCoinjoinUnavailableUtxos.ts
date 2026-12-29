import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import {
    WabiSabiProtocolErrorCode,
    selectCoinjoinAccountByKey,
    selectCoinjoinClient,
} from '@suite/coinjoin';
import { useTranslation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { getUtxoOutpoint } from '@suite-common/wallet-utils';
import { type CoinControlUtxo } from '@trezor/network-module-suite-types';
import { BigNumber } from '@trezor/utils';

interface UseCoinjoinUnavailableUtxosProps {
    account: Account;
    utxo: CoinControlUtxo;
}

// returns memoized message if the UTXO is not available for coinjoin
export const useCoinjoinUnavailableUtxos = ({
    account,
    utxo,
}: UseCoinjoinUnavailableUtxosProps) => {
    const coinjoinAccount = useSelector((state: Parameters<typeof selectCoinjoinAccountByKey>[0]) =>
        selectCoinjoinAccountByKey(state, account.key),
    );
    const coinjoinClient = useSelector((state: Parameters<typeof selectCoinjoinClient>[0]) =>
        selectCoinjoinClient(state, account.key),
    );

    const { translationString } = useTranslation();

    return useMemo(() => {
        if (!coinjoinClient?.allowedInputAmounts) return;

        const imprisonedUtxo = coinjoinAccount?.prison?.[getUtxoOutpoint(utxo)];
        if (imprisonedUtxo?.errorCode === WabiSabiProtocolErrorCode.InputBanned) {
            return translationString('TR_UTXO_SHORT_BANNED_IN_COINJOIN');
        }
        if (imprisonedUtxo?.errorCode === WabiSabiProtocolErrorCode.InputLongBanned) {
            return translationString('TR_UTXO_LONG_BANNED_IN_COINJOIN');
        }

        const amountBN = new BigNumber(utxo.amount);
        if (amountBN.lt(coinjoinClient.allowedInputAmounts.min)) {
            return translationString('TR_AMOUNT_TOO_SMALL_FOR_COINJOIN');
        }
        if (amountBN.gt(coinjoinClient.allowedInputAmounts.max)) {
            return translationString('TR_AMOUNT_TOO_BIG_FOR_COINJOIN');
        }
    }, [utxo, coinjoinAccount?.prison, coinjoinClient, translationString]);
};
