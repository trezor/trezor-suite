import { useMemo } from 'react';

import { type SectionListData } from '@suite-native/trading-atoms';
import { type ReceiveAccount } from '@suite-native/trading-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { usePickableReceiveAccounts } from './usePickableReceiveAccounts';

type UseReceiveAccountsListDataProps = {
    symbol: NetworkSymbol;
};

export const useReceiveAccountsListData = ({ symbol }: UseReceiveAccountsListDataProps) => {
    const accounts = usePickableReceiveAccounts(symbol);

    return useMemo<SectionListData<ReceiveAccount>>(() => {
        const data = accounts.map(account => ({ account }));

        return data.length === 0
            ? []
            : [
                  {
                      key: '',
                      label: '',
                      data,
                      sectionData: undefined,
                  },
              ];
    }, [accounts]);
};
