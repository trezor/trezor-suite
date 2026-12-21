import { useCallback } from 'react';

import type { CryptoId } from 'invity-api';

import { type CryptoAmountFormatterFormatStyle, useFormatters } from '@suite-common/formatters';
import { getNetworkDecimals } from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useTradingUtils } from './useTradingUtils';

const TOKEN_DECIMALS_LENGTH = 16;

export type UseFormatCryptoValueParams = {
    formatStyle?: CryptoAmountFormatterFormatStyle;
};

export const useFormatCryptoValueBySymbol = ({ formatStyle }: UseFormatCryptoValueParams = {}) => {
    const { CryptoAmountFormatter } = useFormatters();

    return useCallback(
        (
            value: string | undefined,
            coinSymbol: string | undefined,
            smallestUnitsOverride?: boolean,
        ): string | undefined => {
            if (value === undefined || !coinSymbol) {
                return undefined;
            }
            const networkDecimals = getNetworkDecimals(coinSymbol);

            return CryptoAmountFormatter.format(value, {
                maxDisplayedDecimals: networkDecimals ?? TOKEN_DECIMALS_LENGTH,
                isBalance: true,
                symbol: coinSymbol as NetworkSymbol,
                isEllipsisAppended: false,
                smallestUnitsOverride,
                formatStyle,
            });
        },
        [CryptoAmountFormatter, formatStyle],
    );
};

export const useFormatCryptoValue = (params?: UseFormatCryptoValueParams) => {
    const { cryptoIdToCoinSymbol } = useTradingUtils();
    const formatBySymbol = useFormatCryptoValueBySymbol(params);

    return (
        value: string | undefined,
        cryptoId: CryptoId | undefined,
        smallestUnitsOverride?: boolean,
    ) => formatBySymbol(value, cryptoId && cryptoIdToCoinSymbol(cryptoId), smallestUnitsOverride);
};
