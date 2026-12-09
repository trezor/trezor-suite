import { type WriteAccountVisibility } from '@suite-common/suite-sync-types';
import { parseAccountKey } from '@suite-common/wallet-utils';

export const createWriteAccountVisibility =
    (): WriteAccountVisibility =>
    ({ storage, data: { accountKey, isHidden } }) => {
        const { accountDescriptor, networkSymbol } = parseAccountKey(accountKey);

        // The label is left out on purpose, so hiding an account keeps its label.
        return storage.data.accounts.update({ accountDescriptor, networkSymbol, isHidden });
    };
