import { useMemo } from 'react';

import {
    type ReceiveAccountOption,
    ReceiveAccountSelect,
} from '../../../../components/ReceiveAccountSelect/ReceiveAccountSelect';
import { useBuyFormActions } from '../../hooks/useBuyFormActions';
import { useBuyFormSelector } from '../../hooks/useBuyFormSelector';
import {
    selectBuyFormReceiveAccountKey,
    selectBuyFormReceiveAccounts,
} from '../../state/buyFormSelectors';

export const BuyReceiveAccountField = () => {
    const receiveAccountKey = useBuyFormSelector(selectBuyFormReceiveAccountKey);
    const receiveAccounts = useBuyFormSelector(selectBuyFormReceiveAccounts);
    const { changeReceiveAccount } = useBuyFormActions();

    const options = useMemo(
        () =>
            receiveAccounts.map((account): ReceiveAccountOption => ({
                accountKey: account.key,
                // TEMPORARY(POC): untranslated plain label. The real receive picker renders
                // AccountLabeling from packages/suite, which @suite/trading cannot import.
                label: `${account.symbol.toUpperCase()} ${account.accountType} #${account.index + 1}`,
            })),
        [receiveAccounts],
    );

    return (
        <ReceiveAccountSelect
            value={receiveAccountKey}
            onChange={changeReceiveAccount}
            options={options}
            label="TR_BUY_RECEIVING_ACCOUNT"
        />
    );
};
