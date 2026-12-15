import { type TransactionReviewOutput } from '@suite-common/wallet-types';

/**
 * The review rows shown as a titled card of label/value lines. A row with a layout of its own
 * (`traded_assets`) is rendered by its own component and stays out of the lines switches.
 */
export type TransactionReviewLinesOutput = Exclude<
    TransactionReviewOutput,
    { type: 'traded_assets' }
>;

export type TransactionReviewLinesOutputType = TransactionReviewLinesOutput['type'];
