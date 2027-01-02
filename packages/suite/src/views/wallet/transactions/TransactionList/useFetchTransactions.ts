import { useCallback, useEffect, useMemo, useState } from 'react';

import { getTxsPerPage } from '@suite-common/suite-utils';
import {
    fetchAllTransactionsForAccountThunk,
    fetchTransactionsPageThunk,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';
import { getSynchronize } from '@trezor/utils';

const getPaging = (network: Account['networkType'], txFetched: number, txTotal: number) => {
    const perPage = getTxsPerPage(network);
    // There is no total in XRP and Stellar, so always presume there could be one more tx and calculate page count accordingly
    const totalItems = network === 'ripple' || network === 'stellar' ? txFetched + 1 : txTotal;
    const pagesTotal = Math.ceil(totalItems / perPage);
    // Consider incomplete pages unfetched unless fetched tx count equals total
    const page = txFetched === totalItems ? pagesTotal : Math.floor(txFetched / perPage);

    return { page, pagesTotal, perPage };
};

export const useFetchTransactions = (
    account: Account,
    transactions: WalletAccountTransaction[],
) => {
    const accountKey = account.key;
    const { page, pagesTotal, perPage } = getPaging(
        account.networkType,
        transactions.length,
        account.history.total,
    );

    const [pagesFetched, setPagesFetched] = useState(page);
    const [fetchedAll, setFetchedAll] = useState(false);

    useEffect(() => {
        setPagesFetched(1);
        setFetchedAll(false);
    }, [accountKey]);

    useEffect(() => {
        if (page > pagesFetched) {
            setPagesFetched(page);
        }
    }, [pagesFetched, page]);

    const isLastPage = pagesFetched >= pagesTotal;

    useEffect(() => {
        if (!fetchedAll && isLastPage) {
            setFetchedAll(true);
        }
    }, [fetchedAll, isLastPage]);

    const synchronize = useMemo(getSynchronize, [accountKey]);
    const { dispatch } = useServices(injectDispatch);

    const fetchPage = useCallback(
        (page: number) =>
            synchronize(() => dispatch(fetchTransactionsPageThunk({ accountKey, page, perPage }))),
        [accountKey, dispatch, perPage, synchronize],
    );

    const fetchAll = useCallback(
        () =>
            synchronize(async () => {
                if (fetchedAll) return;
                // NOTE: load all the transactions along but don't wait for it
                dispatch(fetchAllTransactionsForAccountThunk({ accountKey }));
                await dispatch(
                    fetchTransactionsPageThunk({ accountKey, page: pagesFetched + 1, perPage }),
                );
                setFetchedAll(true);
            }),
        [accountKey, dispatch, fetchedAll, pagesFetched, perPage, synchronize],
    );

    return { fetchPage, fetchAll, fetchedAll };
};
