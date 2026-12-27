import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type OwnAddress, type SearchAccount, type SearchAsset } from './globalSearchTypes';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type CommandAsset = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    symbol: string;
    networkName: string;
};

type CommandAccount = {
    multichainAccountId: MultichainAccountId;
    name: string;
};

/** What a typed command or a pasted address asks Suite to start. */
export type SearchCommand =
    | {
          type: 'move';
          asset: CommandAsset;
          amount: string | undefined;
          /** Left open when the text names no account: the move asks for it. */
          toAccount: CommandAccount | undefined;
          /** Set only when exactly one other account holds the asset. */
          fromAccountId: MultichainAccountId | undefined;
      }
    | { type: 'send'; asset: CommandAsset; amount: string | undefined }
    | {
          type: 'receive';
          asset: CommandAsset | undefined;
          account: CommandAccount | undefined;
      }
    | {
          type: 'send-to-address';
          networkSymbol: NetworkSymbol;
          networkName: string;
          address: string;
      };

const AMOUNT_PATTERN = /^\d+(?:[.,]\d+)?$/;

const toCommandAsset = ({
    networkSymbol,
    contractAddress,
    symbol,
    networkName,
}: SearchAsset): CommandAsset => ({ networkSymbol, contractAddress, symbol, networkName });

const toCommandAccount = ({ multichainAccountId, name }: SearchAccount): CommandAccount => ({
    multichainAccountId,
    name,
});

// A command names an asset exactly, by symbol or by name. A symbol that exists on several
// networks gives one asset per network: the network is never guessed.
const findAssets = (assets: readonly SearchAsset[], text: string) =>
    assets.filter(
        asset => asset.symbol.toLowerCase() === text || asset.name.toLowerCase() === text,
    );

const findAccount = (accounts: readonly SearchAccount[], text: string) =>
    accounts.find(account => account.name.trim().toLowerCase() === text);

type SplitTargetParams = {
    text: string;
    separators: readonly string[];
};

/** Splits "50 usdc to my savings" at its last separator word into what and where. */
const splitTarget = ({ text, separators }: SplitTargetParams) => {
    const position = Math.max(...separators.map(separator => text.lastIndexOf(` ${separator} `)));

    if (position === -1) {
        return { subject: text.trim(), target: undefined };
    }

    const separatorEnd = text.indexOf(' ', position + 1);

    return {
        subject: text.slice(0, position).trim(),
        target: text.slice(separatorEnd + 1).trim(),
    };
};

type ParseSearchCommandsParams = {
    query: string;
    assets: readonly SearchAsset[];
    accounts: readonly SearchAccount[];
};

type ParseTransferParams = ParseSearchCommandsParams & {
    verb: 'send' | 'move';
    rest: string;
};

const parseTransfer = ({ verb, rest, assets, accounts }: ParseTransferParams): SearchCommand[] => {
    const { subject, target } = splitTarget({ text: rest, separators: ['to'] });
    const [firstWord = '', ...otherWords] = subject.split(/\s+/);
    const hasAmount = AMOUNT_PATTERN.test(firstWord);
    const amount = hasAmount ? firstWord.replace(',', '.') : undefined;
    const assetText = (hasAmount ? otherWords.join(' ') : subject).trim();
    const toAccount = target === undefined ? undefined : findAccount(accounts, target);

    // A target that is none of the user's accounts is not something a command can act on.
    if (assetText === '' || (target !== undefined && toAccount === undefined)) {
        return [];
    }

    return findAssets(assets, assetText).map((asset): SearchCommand => {
        if (toAccount === undefined && verb === 'send') {
            return { type: 'send', asset: toCommandAsset(asset), amount };
        }

        const otherHolders = asset.holders.filter(
            holder => holder.multichainAccountId !== toAccount?.multichainAccountId,
        );

        return {
            type: 'move',
            asset: toCommandAsset(asset),
            amount,
            toAccount: toAccount === undefined ? undefined : toCommandAccount(toAccount),
            fromAccountId:
                otherHolders.length === 1 ? otherHolders[0]?.multichainAccountId : undefined,
        };
    });
};

type ParseReceiveParams = ParseSearchCommandsParams & {
    rest: string;
};

const parseReceive = ({ rest, assets, accounts }: ParseReceiveParams): SearchCommand[] => {
    const { subject, target } = splitTarget({ text: rest, separators: ['in', 'to'] });
    const account = target === undefined ? undefined : findAccount(accounts, target);

    if (target !== undefined && account === undefined) {
        return [];
    }

    const commandAccount = account === undefined ? undefined : toCommandAccount(account);

    if (subject === '') {
        // "receive" alone is the plain Receive action, which the search already offers.
        return commandAccount === undefined
            ? []
            : [{ type: 'receive', asset: undefined, account: commandAccount }];
    }

    return findAssets(assets, subject).map((asset): SearchCommand => ({
        type: 'receive',
        asset: toCommandAsset(asset),
        account: commandAccount,
    }));
};

/**
 * Reads a query as a command: "send [amount] <asset> [to <account>]", "move …" as the same
 * between the user's own accounts, and "receive [asset] [in <account>]". Sending to one of the
 * user's own accounts is a move. Anything the text does not name exactly gives no command.
 */
export const parseSearchCommands = ({
    query,
    assets,
    accounts,
}: ParseSearchCommandsParams): SearchCommand[] => {
    const text = query.trim().toLowerCase().replace(/\s+/g, ' ');
    const [verb = ''] = text.split(' ');
    // The leading space lets a separator word stand right after the verb, as in "receive in x".
    const rest = ` ${text.slice(verb.length).trim()}`;

    switch (verb) {
        case 'send':
        case 'move':
            return parseTransfer({ verb, rest, query, assets, accounts });
        case 'receive':
            return parseReceive({ rest, query, assets, accounts });
        default:
            return [];
    }
};

type FindSendToAddressCommandsParams = {
    query: string;
    ownAddresses: readonly OwnAddress[];
    /** Networks the wallet holds a balance on, with their names. */
    networks: readonly Pick<CommandAsset, 'networkSymbol' | 'networkName'>[];
    isAddressValid: (networkSymbol: NetworkSymbol, address: string) => boolean;
};

/**
 * A pasted address that is somebody else's starts a send. An address format several networks
 * share, as on EVM, gives one command per network the wallet has funds on: the network is the
 * user's choice. One of the wallet's own addresses gives none; the search shows its asset.
 */
export const findSendToAddressCommands = ({
    query,
    ownAddresses,
    networks,
    isAddressValid,
}: FindSendToAddressCommandsParams): SearchCommand[] => {
    const address = query.trim();

    if (address === '' || /\s/.test(address)) {
        return [];
    }

    const isOwn = ownAddresses.some(own => own.address.toLowerCase() === address.toLowerCase());

    if (isOwn) {
        return [];
    }

    return networks
        .filter(({ networkSymbol }) => isAddressValid(networkSymbol, address))
        .map(({ networkSymbol, networkName }) => ({
            type: 'send-to-address',
            networkSymbol,
            networkName,
            address,
        }));
};
