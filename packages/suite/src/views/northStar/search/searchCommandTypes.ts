import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

export type CommandAsset = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    symbol: string;
    networkName: string;
};

export type CommandAccount = {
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
