import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type Account } from '@suite-common/wallet-types';
import { getLocationOrigin, isDesktop } from '@trezor/env-utils';

type CreateBuyTradeLinkParams = {
    account: Pick<Account, 'symbol' | 'accountType' | 'index'>;
    paymentId?: string;
};

export const createBuyTradeLink = async (
    { desktopApi }: DesktopApiDep<'getHttpReceiverAddress'>,
    { account, paymentId }: CreateBuyTradeLinkParams,
): Promise<string> => {
    const params = `detail/${account.symbol}/${account.accountType}/${account.index}/${paymentId}`;

    if (isDesktop()) {
        const url = await desktopApi.getHttpReceiverAddress('/buy-redirect');

        return `${url}?p=${encodeURIComponent(`/coinmarket-redirect/${params}`)}`;
    }

    const assetPrefix = process.env.ASSET_PREFIX || '';

    return `${getLocationOrigin()}${assetPrefix}/coinmarket-redirect#${params}`;
};
