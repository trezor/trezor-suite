import type { CryptoId } from 'invity-api';

import { Translation } from '@suite/intl';
import { desktopQueryKeys, useQuery } from '@suite-common/react-query';
import { cryptoIdToNetworkAndContractAddress } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { getStellarInactiveTokens } from '@suite-common/wallet-utils';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectGetAssetActivation } from '@trezor/network-module-suite-types';
import { breakpoints } from '@trezor/theme';

import { useIsContentBelowBreakpoint } from '#src/support/suite/ContentFlex';

type Params = {
    account: Account | undefined;
    receiveCryptoId: CryptoId | undefined;
};

export const useTradingStellarActivation = ({ account, receiveCryptoId }: Params) => {
    const { getAssetActivation } = useServices(injectGetAssetActivation);
    const isContentBelowBreakpoint = useIsContentBelowBreakpoint(breakpoints.tablet);
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- cache identity is account.symbol + account.key; the queryFn passes the full account to getStellarInactiveTokens, but the extra fields aren't part of the key
    const { data: inactiveTokens, refetch } = useQuery({
        enabled: account?.symbol === 'xlm',
        queryKey: desktopQueryKeys.inactiveTokens(account?.symbol ?? 'xlm', account?.key),
        queryFn: () => getStellarInactiveTokens(account!),
        initialData: [],
    });

    const { network, contractAddress } = cryptoIdToNetworkAndContractAddress(receiveCryptoId);
    const inactiveToken =
        network?.networkType === 'stellar'
            ? inactiveTokens?.find(token => token.contract === contractAddress)
            : undefined;

    if (!inactiveToken || !account) {
        return { stellarActivateButton: null };
    }

    const activateToken = async () => {
        const result = await getAssetActivation(account.symbol)?.activate({
            account,
            contractAddress: inactiveToken.contract,
        });
        if (result === 'completed') {
            refetch();
        }
    };

    const stellarActivateButton = (
        <Button
            intent="brand"
            margin={{ top: 16 }}
            size="large"
            minWidth={160}
            width={isContentBelowBreakpoint ? undefined : '100%'}
            onClick={activateToken}
        >
            <Translation id="TR_ACTIVATE_TOKEN" values={{ token: inactiveToken.symbol }} />
        </Button>
    );

    return { stellarActivateButton };
};
