import { type TokenInfo } from '@trezor/connect';

import { type StakeType } from './ethereumStaking';
import {
    type FormState,
    type FormStateTradingCryptoCurrency,
    type FormStateTradingFiatCurrency,
} from './sendForm';
import { type YieldClaimReward } from './stablecoinYield';

/**
 * What a transaction review reads of the form that composed the transaction. A source without a
 * form, such as a Connect call, gives only what it knows.
 */
export type TransactionReviewForm = Partial<
    Pick<
        FormState,
        | 'transactionData'
        | 'trading'
        | 'tronStaking'
        | 'destinationTag'
        | 'feeLimit'
        | 'bitcoinLocktimeBlockHeight'
        | 'bitcoinLocktimeDatetime'
        | 'setMaxOutputId'
        | 'outputs'
    >
> & {
    stakeType?: StakeType;
};

export type TransactionReviewOutput =
    | {
          type:
              | 'opreturn'
              | 'data'
              | 'note'
              | 'locktime'
              | 'fee'
              | 'destination-tag'
              | 'signing-with'
              | 'network'
              | 'timebounds'
              | 'txid'
              | 'address'
              | 'amount'
              | 'gas'
              | 'contract'
              | 'regular_legacy'
              | 'approve_data'
              | 'recipient_name'
              | 'swap_intent'
              | 'contract_intent'
              | 'tron-vote'
              | 'tron-withdraw'
              | 'tron-claim'
              | 'fee-limit';
          label?: string;
          value: string;
          value2?: string;
          token?: TokenInfo;
          send?: undefined;
          receive?: undefined;
          receiveAddress?: undefined;
      }
    | {
          type: 'fee-replace';
          label?: undefined;
          value: string;
          value2: string;
          token?: undefined;
          send?: undefined;
          receive?: undefined;
          receiveAddress?: undefined;
      }
    | {
          type: 'reduce-output';
          label: string;
          value: string;
          value2: string;
          token?: undefined;
          send?: undefined;
          receive?: undefined;
          receiveAddress?: undefined;
      }
    | {
          type: 'traded_assets';
          value: string;
          value2: string;
          label?: undefined;
          token?: undefined;
          send: FormStateTradingCryptoCurrency;
          receive?: FormStateTradingCryptoCurrency | FormStateTradingFiatCurrency;
          receiveAddress?: string;
      }
    | {
          type: 'rewards';
          rewards: YieldClaimReward[];
          value?: undefined;
          value2?: undefined;
          label?: undefined;
          token?: undefined;
          send?: undefined;
          receive?: undefined;
          receiveAddress?: undefined;
      };

export type TransactionReviewOutputType = TransactionReviewOutput['type'];
export type TransactionReviewOutputState = 'active' | 'success' | undefined;

export type TransactionReviewStatefulOutput = TransactionReviewOutput & {
    state: TransactionReviewOutputState;
};

export type TransactionReviewSummaryOutput = {
    state: TransactionReviewOutputState;
    totalSpent: string;
    fee: string;
};
