import { useEffect } from 'react';

import { gotoThunk, selectCanNavigate } from '@suite/router';
import { useRefreshStakingProductInfo } from '@suite-common/earn-staking';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useIsRouteAccountPending } from '#src/components/earn/utils/useIsRouteAccountPending';
import { useSelector } from '#src/hooks/suite/useSelector';
import { EarnLayoutFallback } from '#src/views/earn/EarnLayoutFallback';

import { StakingPositionDetailContent } from './StakingPositionDetailContent';
import { useStakingRouteProductDescriptor } from './useStakingRouteProductDescriptor';

export const StakingPositionDetail = () => {
    const { dispatch } = useServices(injectDispatch);
    const { account, routeParams, failure, productId, descriptor } =
        useStakingRouteProductDescriptor();
    const isAccountPending = useIsRouteAccountPending();

    useRefreshStakingProductInfo();

    const redirectProductId =
        descriptor !== null &&
        descriptor.networkSymbol === account?.symbol &&
        descriptor.id !== productId
            ? descriptor.id
            : null;

    // An open modal blocks every navigation, so the address waits for it to close.
    const canNavigate = useSelector(selectCanNavigate);

    // The address follows the product the page shows. It replaces the stale entry, which a back
    // would otherwise return to only to be sent forward again.
    useEffect(() => {
        if (!canNavigate || redirectProductId === null || account === undefined) {
            return;
        }

        dispatch(
            gotoThunk({
                routeName: 'earn-staking-position',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                    productId: redirectProductId,
                },
                replace: true,
            }),
        );
    }, [account, canNavigate, dispatch, redirectProductId]);

    if (!routeParams) {
        return (
            <EarnLayoutFallback
                layoutState={{ status: 'invalid', reason: 'missing-route-params' }}
            />
        );
    }

    if (failure !== null) {
        return <EarnLayoutFallback layoutState={{ status: 'account-failed', failure }} />;
    }

    if (!account && isAccountPending) {
        return <EarnLayoutFallback layoutState={{ status: 'loading' }} />;
    }

    if (!account) {
        return (
            <EarnLayoutFallback layoutState={{ status: 'invalid', reason: 'missing-account' }} />
        );
    }

    // A product of another network cannot hold a position of this account.
    if (descriptor?.networkSymbol !== account.symbol) {
        return (
            <EarnLayoutFallback layoutState={{ status: 'invalid', reason: 'missing-product' }} />
        );
    }

    return (
        <StakingPositionDetailContent
            key={`${account.key}/${descriptor.id}`}
            account={account}
            descriptor={descriptor}
        />
    );
};
