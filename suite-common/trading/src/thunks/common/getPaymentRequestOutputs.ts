import { type PaymentRequestOutput } from 'invity-api';

import type { Network } from '@suite-common/wallet-config';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import solana from '@trezor/network-solana/runtime';
import { createThunk } from '@trezor/redux-utils';

import { TRADING_THUNK_PREFIX } from '../../constants';
import { type TradingError } from '../../types';
import {
    formatSlip24AddressByNetwork,
    formatSlip24SendAmountByNetwork,
} from '../../utils/signature/signatureUtils';
import { toTradingError } from '../../utils/tradingErrorUtils';

export const getPaymentRequestOutputsThunk = createThunk<
    PaymentRequestOutput[],
    {
        network: Network;
        composedLevels: GeneralPrecomposedTransactionFinal;
        destinationTag?: string;
    },
    { rejectValue: TradingError }
>(
    `${TRADING_THUNK_PREFIX}/getPaymentRequestOutputs`,
    async ({ network, composedLevels, destinationTag }, { rejectWithValue, fulfillWithValue }) => {
        const outputs: PaymentRequestOutput[] = [];

        for (const output of composedLevels.outputs) {
            const amount = formatSlip24SendAmountByNetwork({ value: output.amount, network });
            if ('address' in output && output.address) {
                let sendAddress = output.address;

                // solana sends tokens to associated token accounts not to base account
                if (network.networkType === 'solana' && composedLevels?.token?.contract) {
                    try {
                        const { contract, standard } = composedLevels.token;
                        const { getAssociatedTokenAccountAddress } = await solana();
                        const associatedTokenAccountAddress =
                            await getAssociatedTokenAccountAddress(
                                output.address,
                                contract,
                                standard === 'SPL' ? 'spl-token' : 'spl-token-2022',
                            );

                        sendAddress = associatedTokenAccountAddress.toString();
                    } catch (error) {
                        return rejectWithValue(
                            toTradingError(error, {
                                type: 'sign-tx-error',
                                code: 'payment-requests-failed',
                            }),
                        );
                    }
                }

                outputs.push({
                    amount,
                    address: formatSlip24AddressByNetwork({
                        address: sendAddress,
                        network,
                        destinationTag,
                    }),
                });
            }
        }

        return fulfillWithValue(outputs);
    },
);
