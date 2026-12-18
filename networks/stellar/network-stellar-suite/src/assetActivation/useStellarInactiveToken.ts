import { desktopQueryKeys, skipToken, useQuery } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';
import { getStellarInactiveTokens } from '@suite-common/wallet-utils';

// TODO: Replace with the asset activation status of the Stellar network module.
export const useStellarInactiveToken = (
    account: Account | null | undefined,
    contractAddress: string | undefined,
) => {
    const stellarAccount = account?.symbol === 'xlm' && contractAddress ? account : undefined;

    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- cache identity is account.symbol + account.key; the queryFn passes the full account to getStellarInactiveTokens, but the extra fields aren't part of the key
    const { data: inactiveTokens, refetch } = useQuery({
        queryKey: desktopQueryKeys.inactiveTokens(account?.symbol ?? 'xlm', account?.key),
        queryFn: stellarAccount ? () => getStellarInactiveTokens(stellarAccount) : skipToken,
    });

    const inactiveToken = inactiveTokens?.find(token => token.contract === contractAddress);

    if (!stellarAccount || !inactiveToken) {
        return undefined;
    }

    return { account: stellarAccount, token: inactiveToken, refetch };
};
