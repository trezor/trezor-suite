import { useState } from 'react';
import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import {
    selectAllAccountsToList,
    syncAccountsWithBlockchainThunk,
} from '@suite-common/wallet-core';
import { IconButton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowsClockwiseIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

/** Fetches the balances and transactions of every listed account again, without reloading the app. */
export const RefreshButton = () => {
    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);
    const accounts = useSelector(selectAllAccountsToList);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const label = translationString('TR_TOP_BAR_REFRESH');

    const handleClick = async () => {
        const networkSymbols = [...new Set(accounts.map(account => account.symbol))];

        setIsRefreshing(true);
        await Promise.all(
            networkSymbols.map(networkSymbol =>
                dispatch(syncAccountsWithBlockchainThunk(networkSymbol)),
            ),
        );
        setIsRefreshing(false);
    };

    return (
        <IconButton
            icon={ArrowsClockwiseIcon}
            size="small"
            priority="secondary"
            intent="neutral"
            aria-label={label}
            tooltip={{ content: label }}
            isDisabled={accounts.length === 0}
            isLoading={isRefreshing}
            onClick={handleClick}
            data-testid="@top-bar/refresh"
        />
    );
};
