import { type SearchAccount, type SearchAsset } from './globalSearchTypes';
import { parseSearchCommands } from './searchCommands';

const STABLECOIN_SYMBOLS = ['USDC', 'USDT', 'DAI'];
const EXAMPLE_AMOUNT = 50;
const MAX_HINTS = 3;

type BuildSearchHintsParams = {
    assets: readonly SearchAsset[];
    accounts: readonly SearchAccount[];
};

const byFiatValue = (a: SearchAsset, b: SearchAsset) =>
    (b.fiatValue?.toNumber() ?? 0) - (a.fiatValue?.toNumber() ?? 0);

const isStablecoin = (asset: SearchAsset) => STABLECOIN_SYMBOLS.includes(asset.symbol);

/**
 * Example commands for the empty search field, written with the user's own assets and account
 * names. Each one is run through the command parser before it is offered, so a hint always leads
 * to a result: a name the parser cannot read, such as one with " to " in it, gives no hint.
 */
export const buildSearchHints = ({ assets, accounts }: BuildSearchHintsParams): string[] => {
    const isCommand = (text: string) =>
        parseSearchCommands({ query: text, assets, accounts }).length > 0;
    const firstCommand = (texts: readonly string[]) => texts.find(isCommand);

    const namedAssets = assets.filter(asset => asset.symbol !== '').sort(byFiatValue);
    const [mainAccount, ...otherAccounts] = accounts;

    if (mainAccount === undefined) {
        return [];
    }

    const bitcoin = namedAssets.find(asset => asset.symbol === 'BTC');
    const receiveAsset = bitcoin ?? namedAssets[0];
    const receiveSymbol = receiveAsset?.symbol.toLowerCase();

    if (otherAccounts.length === 0) {
        const sendAsset = namedAssets.find(asset => asset !== receiveAsset) ?? receiveAsset;

        return [
            receiveSymbol === undefined ? undefined : firstCommand([`receive ${receiveSymbol}`]),
            sendAsset === undefined
                ? undefined
                : firstCommand([`send ${sendAsset.symbol.toLowerCase()}`]),
        ].filter(hint => hint !== undefined);
    }

    // Money moves to an account that is not the only one holding the asset. The accounts after
    // the first come first: they are the ones the user made for a purpose.
    const getTargets = (asset: SearchAsset) =>
        [...otherAccounts, mainAccount].filter(account =>
            asset.holders.some(
                holder => holder.multichainAccountId !== account.multichainAccountId,
            ),
        );

    const stablecoin = namedAssets.find(isStablecoin);
    const moveAsset =
        namedAssets.find(asset => !isStablecoin(asset) && asset !== receiveAsset) ??
        namedAssets.find(asset => !isStablecoin(asset));

    const getStablecoinHints = (asset: SearchAsset) => {
        // An amount the wallet does not hold would be a poor example.
        const amount = asset.fiatValue?.gte(EXAMPLE_AMOUNT) ? `${EXAMPLE_AMOUNT} ` : '';

        return getTargets(asset).map(
            account => `send ${amount}${asset.symbol.toLowerCase()} to ${account.name}`,
        );
    };

    const hints = [
        stablecoin === undefined ? undefined : firstCommand(getStablecoinHints(stablecoin)),
        receiveSymbol === undefined
            ? undefined
            : firstCommand([
                  ...otherAccounts.map(account => `receive ${receiveSymbol} in ${account.name}`),
                  // Without an account name the parser can read, the plain form still works.
                  `receive ${receiveSymbol}`,
              ]),
        moveAsset === undefined
            ? undefined
            : firstCommand([
                  ...getTargets(moveAsset).map(
                      account => `move ${moveAsset.symbol.toLowerCase()} to ${account.name}`,
                  ),
                  `send ${moveAsset.symbol.toLowerCase()}`,
              ]),
    ].filter(hint => hint !== undefined);

    return [...new Set(hints)].slice(0, MAX_HINTS);
};
