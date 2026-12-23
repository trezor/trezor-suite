import { type TranslationFunction } from '@suite/intl';
import { getNetwork, isSingleAccountType } from '@suite-common/wallet-config';
import { isGroupableEvmAccount } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getTitleForCoinjoinAccount } from '@suite-common/wallet-utils';

type GetDefaultAccountLabelParams = Pick<
    Account,
    'accountType' | 'symbol' | 'index' | 'visible' | 'failed' | 'imported'
>;

export const getDefaultAccountLabel = (
    translationString: TranslationFunction,
    account: GetDefaultAccountLabelParams,
    evmEnabled = false,
) => {
    const { accountType, symbol, index = 0 } = account;

    if (accountType === 'coinjoin') {
        return translationString(getTitleForCoinjoinAccount(symbol));
    }

    const network = getNetwork(symbol);

    // a single-account type has no other accounts to number against
    if (isSingleAccountType(network, accountType)) {
        return network.name;
    }

    return translationString('LABELING_ACCOUNT', {
        networkName:
            evmEnabled && isGroupableEvmAccount(account)
                ? translationString('TR_EVM_ACCOUNT_NAME')
                : network.name,
        index: index + 1,
    });
};
