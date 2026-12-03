import { useEffect } from 'react';

import { gotoThunk, selectCanNavigate } from '@suite/router';
import {
    selectResolvedStakingProductDescriptor,
    useRefreshStakingProductInfo,
} from '@suite-common/earn-staking';
import { type StakingProductId, stakingProductIdSchema } from '@suite-common/earn-staking-common';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useIsRouteAccountPending } from '#src/components/earn/utils/useIsRouteAccountPending';
import { useStakingRouteAccount } from '#src/components/earn/utils/useStakingRouteAccount';
import { useSelector } from '#src/hooks/suite/useSelector';
import { EarnLayoutFallback } from '#src/views/earn/EarnLayoutFallback';

import { StakingPositionDetailContent } from './StakingPositionDetailContent';

const parseRouteProductId = (value: string | undefined): StakingProductId | null => {
    const result = stakingProductIdSchema.safeParse(value);

    return result.success ? result.data : null;
};

export const StakingPositionDetail = () => {
    const { dispatch } = useServices(injectDispatch);
    const { account, routeParams } = useStakingRouteAccount();
    const isAccountPending = useIsRouteAccountPending();

    useRefreshStakingProductInfo();

    const productId = parseRouteProductId(routeParams?.productId);

    // The route may name a product the account no longer holds, as after an update of the
    // provider, so the page shows the one it resolves to and the link stays valid.
    const descriptor = useSelector(state =>
        productId === null || account === undefined
            ? null
            : selectResolvedStakingProductDescriptor(state, account.key, productId),
    );

    const accountSymbol = account?.symbol;
    const accountIndex = account?.index;
    const accountType = account?.accountType;
    const redirectProductId =
        descriptor !== null &&
        descriptor.networkSymbol === accountSymbol &&
        descriptor.id !== productId
            ? descriptor.id
            : null;

    // An open modal blocks every navigation, so the address waits for it to close.
    const canNavigate = useSelector(selectCanNavigate);

    // The address follows the product the page shows. It replaces the stale entry, which a back
    // would otherwise return to only to be sent forward again.
    useEffect(() => {
        if (
            !canNavigate ||
            redirectProductId === null ||
            accountSymbol === undefined ||
            accountIndex === undefined ||
            accountType === undefined
        ) {
            return;
        }

        dispatch(
            gotoThunk({
                routeName: 'earn-staking-position',
                params: {
                    symbol: accountSymbol,
                    accountIndex,
                    accountType,
                    productId: redirectProductId,
                },
                replace: true,
            }),
        );
    }, [accountIndex, accountSymbol, accountType, canNavigate, dispatch, redirectProductId]);

    if (!routeParams) {
        return (
            <EarnLayoutFallback
                layoutState={{ status: 'invalid', reason: 'missing-route-params' }}
            />
        );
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

    return <StakingPositionDetailContent account={account} descriptor={descriptor} />;
};
