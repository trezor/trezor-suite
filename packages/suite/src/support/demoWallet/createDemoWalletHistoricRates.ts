import { toTokenAddress } from '@suite-common/tokens';
import { type RatesByTimestamps, asTimestamp } from '@suite-common/wallet-types';
import { getFiatRateKey, roundTimestampToNearestPastHour } from '@suite-common/wallet-utils';

import { type DemoWalletAccount } from './createDemoWalletAccount';
import { DEMO_CONTRACTS } from './demoWalletAddresses';

// One price per asset for the whole month: enough for the fiat column, and it keeps the amounts
// of the fixtures consistent (the swap of 0.5 ETH for 1,640 USDC sets the price of ether).
const NATIVE_USD_RATES: Record<string, number> = {
    btc: 96_400,
    eth: 3_280,
    sol: 164.5,
    ada: 0.62,
    trx: 0.29,
    xrp: 2.35,
    // Base pays its fees in ether.
    base: 3_280,
};

const TOKEN_USD_RATES: Record<string, number> = {
    [DEMO_CONTRACTS.usdc]: 1,
    [DEMO_CONTRACTS.usdt]: 1,
    [DEMO_CONTRACTS.usdcOnBase]: 1,
    [DEMO_CONTRACTS.usdcOnSolana]: 1,
    [DEMO_CONTRACTS.weth]: 3_280,
    // 0.0001 ETH bought 0.0000806628 wstETH in the Lido fixture.
    [DEMO_CONTRACTS.wstEth]: 4_066.31,
};

/**
 * Dollar rates for the hour of every demo transaction, keyed the way the fiat rates reducer keeps
 * historic rates. Seeding them makes the fiat column work offline; with another fiat currency
 * selected the rates are missing and the app fetches real ones, as it does for any transaction.
 */
export const createDemoWalletHistoricRates = (
    accounts: readonly DemoWalletAccount[],
): RatesByTimestamps => {
    const rates: RatesByTimestamps = {};

    accounts
        .flatMap(({ transactions }) => transactions)
        .forEach(({ symbol, blockTime, tokens }) => {
            if (blockTime === undefined) return;

            const timestamp = roundTimestampToNearestPastHour(asTimestamp(blockTime));
            const pairs = [
                { key: getFiatRateKey(symbol, 'usd'), rate: NATIVE_USD_RATES[symbol] },
                ...tokens.map(({ contract }) => ({
                    key: getFiatRateKey(symbol, 'usd', toTokenAddress(contract)),
                    rate: TOKEN_USD_RATES[contract],
                })),
            ];

            pairs.forEach(({ key, rate }) => {
                if (rate === undefined) return;

                rates[key] = { ...rates[key], [timestamp]: rate };
            });
        });

    return rates;
};
