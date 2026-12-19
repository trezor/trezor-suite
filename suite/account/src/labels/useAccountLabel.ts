import { useMemo } from 'react';
import { shallowEqual, useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import {
    type WalletCoreCompoundRootState,
    selectEvmAccountMembers,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';

import { getDefaultAccountLabel } from './getDefaultAccountLabel';
import { type SelectAccountLabelState, selectAccountLabel } from './selectAccountLabel';

type AccountLabelResult = {
    label: string;
    defaultLabel: string;
    labelAccountKey: AccountKey;
    replacedLabelAccountKeys: AccountKey[];
    isEvm: boolean;
};

type UseAccountLabelParams = {
    account: Omit<Account, 'accountLabel'>;
};

const readLabel = (state: SelectAccountLabelState, account: UseAccountLabelParams['account']) =>
    selectAccountLabel(state, {
        accountDescriptor: account.descriptor,
        accountKey: account.key,
        deviceStaticId: account.deviceState,
        networkSymbol: account.symbol,
    });

export const useAccountLabel = ({ account }: UseAccountLabelParams): AccountLabelResult => {
    const { translationString } = useTranslation();

    const members = useSelector((state: WalletCoreCompoundRootState) =>
        selectEvmAccountMembers(state, account.key),
    );
    const isEvm = members.length > 0;
    // An EVM account has one label, saved on its first network. A label from another network
    // is shown until the next edit moves it there.
    const labelAccount = members[0] ?? account;
    const labelledMembers = useSelector(
        (state: SelectAccountLabelState) => members.filter(member => readLabel(state, member)),
        shallowEqual,
    );
    const accountLabel = useSelector((state: SelectAccountLabelState) =>
        readLabel(state, labelledMembers[0] ?? labelAccount),
    );
    const replacedLabelAccountKeys = useMemo(
        () =>
            labelledMembers
                .filter(member => member.key !== labelAccount.key)
                .map(member => member.key),
        [labelledMembers, labelAccount.key],
    );
    const defaultLabel = getDefaultAccountLabel(translationString, account, isEvm);

    return {
        label: accountLabel || defaultLabel,
        defaultLabel,
        labelAccountKey: labelAccount.key,
        replacedLabelAccountKeys,
        isEvm,
    };
};
