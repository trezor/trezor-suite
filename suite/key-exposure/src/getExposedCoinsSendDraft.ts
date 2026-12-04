import { type Account, type FormState } from '@suite-common/wallet-types';
import { getDefaultValues } from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type AccountUtxo } from '@trezor/connect';

type GetExposedCoinsSendDraftParams = {
    utxos: AccountUtxo[];
    baseCurrency: BaseCurrencyCode;
    networkType: Account['networkType'];
};

/**
 * A send form draft with coin control open and exactly the given coins selected, the same state
 * the form reaches when the user ticks them by hand. Recipient and amount stay empty.
 */
export const getExposedCoinsSendDraft = ({
    utxos,
    baseCurrency,
    networkType,
}: GetExposedCoinsSendDraftParams): FormState => {
    const defaultValues = getDefaultValues(
        { value: baseCurrency, label: baseCurrency },
        networkType,
    );

    return {
        ...defaultValues,
        options: [...defaultValues.options, 'utxoSelection'],
        isCoinControlEnabled: true,
        selectedUtxos: utxos,
    };
};
