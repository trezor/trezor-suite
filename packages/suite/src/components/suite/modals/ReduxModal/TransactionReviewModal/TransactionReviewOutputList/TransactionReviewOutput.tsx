import { Translation } from '@suite/intl';
import {
    type Account,
    type StakeType,
    type TransactionReviewOutput as TransactionReviewOutputType,
} from '@suite-common/wallet-types';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import { type EvmTransactionPurpose } from '@trezor/network-ethereum-suite-common';

import { TransactionReviewOutputAssets } from './TransactionReviewOutputAssets';
import { type TransactionReviewOutputElementProps } from './TransactionReviewOutputElement';
import { TransactionReviewOutputLines } from './TransactionReviewOutputLines/TransactionReviewOutputLines';

export type TransactionReviewOutputCommonProps = {
    state: TransactionReviewOutputElementProps['state'];
    account: Account;
    isRbf: boolean;
    stakeType?: StakeType;
    isTrading?: boolean;
    evmTxType?: EvmTransactionPurpose;
    nativeToken?: TokenInfo;
    isTronStakeFreeze?: boolean;
};

export type TransactionReviewOutputProps = TransactionReviewOutputCommonProps &
    TransactionReviewOutputType;

/**
 * One step of the review. A row with a layout of its own gets a case and a component here; every
 * other row is a titled card of lines.
 */
export const TransactionReviewOutput = (props: TransactionReviewOutputProps) => {
    switch (props.type) {
        case 'traded_assets':
            return (
                <TransactionReviewOutputAssets
                    title={
                        <Translation id={props.receiveAddress ? 'TR_CONTRACT' : 'TR_MY_ASSETS'} />
                    }
                    state={props.state}
                    send={props.send}
                    receive={props.receive}
                    receiveAddress={props.receiveAddress}
                />
            );
        default:
            return <TransactionReviewOutputLines {...props} />;
    }
};
