import { type BuyTrade, type BuyTradeQuoteRequest, type BuyTradeStatus } from 'invity-api';

import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type Account } from '@suite-common/wallet-types';
import { getLocationOrigin, isDesktop } from '@trezor/env-utils';

import { buildHttpReceiverRedirectUrl } from './tradingUtils';

export const createQuoteLink = async (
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

export const createTxLink = async (
    { desktopApi }: DesktopApiDep<'getHttpReceiverAddress'>,
    trade: BuyTrade,
    account: Account,
): Promise<string> => {
    const locationOrigin = getLocationOrigin();
    const assetPrefix = process.env.ASSET_PREFIX || '';
    const params = `detail/${account.symbol}/${account.accountType}/${account.index}/${trade.paymentId}`;

    if (isDesktop()) {
        const address = await desktopApi.getHttpReceiverAddress('/buy-redirect');

        return buildHttpReceiverRedirectUrl(address, `/coinmarket-redirect/${params}`);
    }

    return `${locationOrigin}${assetPrefix}/coinmarket-redirect#${params}`;
};

export const getStatusMessage = (status: BuyTradeStatus) => {
    switch (status) {
        case 'LOGIN_REQUEST':
        case 'APPROVAL_PENDING':
            return 'TR_BUY_STATUS_PENDING';
        case 'SUBMITTED':
            return 'TR_BUY_STATUS_PENDING_GO_TO_GATEWAY';
        case 'WAITING_FOR_USER':
            return 'TR_BUY_STATUS_ACTION_REQUIRED';
        case 'BLOCKED':
        case 'ERROR':
            return 'TR_BUY_STATUS_ERROR';
        case 'SUCCESS':
            return 'TR_BUY_STATUS_SUCCESS';
        default:
            return 'TR_BUY_STATUS_PENDING';
    }
};
