import { type BuyTradeQuoteRequest } from 'invity-api';

import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type Account } from '@suite-common/wallet-types';
import { getLocationOrigin, isDesktop } from '@trezor/env-utils';

import { buildHttpReceiverRedirectUrl } from '../../../utils/buildHttpReceiverRedirectUrl';

export const createBuyQuoteLink = async (
    { desktopApi }: DesktopApiDep<'getHttpReceiverAddress'>,
    request: BuyTradeQuoteRequest,
    account: Account,
): Promise<string> => {
    const assetPrefix = process.env.ASSET_PREFIX || '';
    const locationOrigin = getLocationOrigin();
    let hash: string;

    if (request.wantCrypto) {
        hash = `qc/${request.country}/${request.fiatCurrency}/${request.cryptoStringAmount}/${request.receiveCurrency}/${request.paymentMethod}`;
    } else {
        hash = `qf/${request.country}/${request.fiatCurrency}/${request.fiatStringAmount}/${request.receiveCurrency}/${request.paymentMethod}`;
    }

    const params = `offers/${account.symbol}/${account.accountType}/${account.index}/${hash}`;

    if (isDesktop()) {
        const address = await desktopApi.getHttpReceiverAddress('/buy-redirect');

        return buildHttpReceiverRedirectUrl(address, `/coinmarket-redirect/${params}`);
    }

    return `${locationOrigin}${assetPrefix}/coinmarket-redirect#${params}`;
};
