import { selectLabeledUnusedAddresses } from '@suite/address';
import { getReceiveAddressForFlowEntry } from '@suite-common/address';
import { selectTouchedAddresses } from '@suite-common/receive';
import { selectPendingAccountAddresses } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountAddress } from './AccountAddress';

type AccountFreshAddressProps = {
    account: Account;
};

export const AccountFreshAddress = ({ account }: AccountFreshAddressProps) => {
    const touchedAddresses = useSelector(state => selectTouchedAddresses(state, account.key));
    const pendingAddresses = useSelector(state =>
        selectPendingAccountAddresses(state, account.key),
    );
    const labeledUnusedAddresses = useSelector(state =>
        selectLabeledUnusedAddresses(state, account),
    );

    const freshAddress = getReceiveAddressForFlowEntry({
        account,
        touchedAddresses,
        labeledUnusedAddresses,
        pendingAddresses,
        isAccountUtxoBased: true,
    });

    if (!freshAddress) {
        return null;
    }

    return <AccountAddress value={freshAddress.address} />;
};
