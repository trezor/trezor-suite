import { useState } from 'react';

import { type Account } from '@suite-common/wallet-types';

type EarnAccountChoiceOrigin = 'opportunity' | 'account-choice';

type UseEarnAccountChoiceParams = {
    accounts: readonly Account[];
    onOpen: (account: Account, origin: EarnAccountChoiceOrigin) => void;
    onChoiceStart?: () => void;
    onChoiceCancel: () => void;
};

// An opportunity opens for one account: the only one of its network right away, otherwise the one
// the user picks from the rest.
export const useEarnAccountChoice = ({
    accounts,
    onOpen,
    onChoiceStart,
    onChoiceCancel,
}: UseEarnAccountChoiceParams) => {
    const [isChoosing, setIsChoosing] = useState(false);

    const enter = () => {
        const [onlyAccount] = accounts;

        if (accounts.length === 1 && onlyAccount) {
            onOpen(onlyAccount, 'opportunity');

            return;
        }

        setIsChoosing(true);
        onChoiceStart?.();
    };

    const choose = (account: Account) => {
        setIsChoosing(false);
        onOpen(account, 'account-choice');
    };

    const cancel = () => {
        setIsChoosing(false);
        onChoiceCancel();
    };

    return { isChoosing, enter, choose, cancel };
};
