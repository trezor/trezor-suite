import {
    ERRORS,
    SolanaSignTransaction as SolanaSignTransactionSchema,
    SolanaTxAdditionalInfo,
    UI_REQUESTS,
    UI_RESPONSE,
    createUiRequestMessage,
} from '@trezor/connect-common';
import type { PROTO } from '@trezor/connect-common';
import solana from '@trezor/network-solana/runtime';
import { Assert } from '@trezor/schema-utils';

import type { MethodContext, MethodMessage } from '../../../core/AbstractMethod';
import { AbstractMethod } from '../../../core/AbstractMethod';
import { getMiscNetwork } from '../../../data/coinInfo';
import { getDefinitionsVersion } from '../../../utils/definitionsUtils';
import { validatePath } from '../../../utils/pathUtils';
import {
    PAYMENT_REQUEST_AMOUNT_BYTES,
    encodePaymentRequestAmount,
} from '../../../utils/paymentRequest';
import { getSolanaTokenDefinition } from '../solanaDefinitions';

type Params = { proto: PROTO.SolanaSignTx; serialize: boolean };

// A v1 transaction (SIMD-0385) starts with the version byte, also when serialized: v1 puts the
// signatures after the message. The Solana runtime loads asynchronously, but the constructor must
// set the required firmware capabilities, so the byte is compared directly.
const isV1Transaction = (serializedTx: string) => serializedTx.slice(0, 2).toLowerCase() === '81';

export default class SolanaSignTransaction extends AbstractMethod<'solanaSignTransaction', Params> {
    constructor(message: MethodMessage<'solanaSignTransaction'>) {
        const { payload } = message;

        // validate bundle type
        Assert(SolanaSignTransactionSchema, payload);

        const path = validatePath(payload.path, 2);

        let additional_info;

        if (payload.additionalInfo) {
            Assert(SolanaTxAdditionalInfo, payload.additionalInfo);

            const token_accounts_infos =
                payload.additionalInfo.tokenAccountsInfos?.map(tokenAccountInfo => ({
                    base_address: tokenAccountInfo.baseAddress,
                    token_program: tokenAccountInfo.tokenProgram,
                    token_mint: tokenAccountInfo.tokenMint,
                    token_account: tokenAccountInfo.tokenAccount,
                })) ?? [];

            additional_info = { token_accounts_infos };
        }

        const proto = {
            address_n: path,
            serialized_tx: payload.serializedTx,
            additional_info,
            payment_req: payload.payment_req
                ? encodePaymentRequestAmount(
                      payload.payment_req,
                      PAYMENT_REQUEST_AMOUNT_BYTES.DEFAULT,
                  )
                : undefined,
            chunkify: typeof payload.chunkify === 'boolean' ? payload.chunkify : false,
            replace_blockhash: payload.replaceBlockhash,
        };

        const params = { proto, serialize: !!payload.serialize };

        super(message, params);

        this.requiredDeviceCapabilities = ['Capability_Solana'];
        this.requiredFirmwareCoins = [getMiscNetwork('sol')];
        if (isV1Transaction(payload.serializedTx)) {
            this.requiredFirmwareCapabilities = ['solanaV1Transaction'];
        }
    }

    // The definition version depends on the device firmware, so it is fetched in run(), once the
    // device is known.
    private async setTokenDefinition() {
        const additionalInfo = this.params.proto.additional_info;
        const token = additionalInfo?.token_accounts_infos?.[0];
        if (!additionalInfo || !token) return;

        const tokenDefinition = await getSolanaTokenDefinition({
            mintAddress: token.token_mint,
            version: getDefinitionsVersion(this.getDevice()),
        });
        if (!tokenDefinition) return;

        additionalInfo.encoded_token = tokenDefinition;
    }

    // The device asks only after the user's review, so that a slow review does not let the
    // blockhash expire.
    private async requestBlockhash({ sendCoreMessage, createUiPromise }: MethodContext) {
        const device = this.getDevice();
        const uiPromise = createUiPromise(UI_RESPONSE.RECEIVE_SOLANA_BLOCKHASH, device);
        sendCoreMessage(
            createUiRequestMessage(
                UI_REQUESTS.REQUEST_SOLANA_BLOCKHASH,
                { device: device.toMessageObject() },
                { requestId: uiPromise.requestId },
            ),
        );
        const { payload: response } = await uiPromise.promise;
        if (!response.success) {
            throw new ERRORS.TrezorError(response.error.code, response.error.message);
        }

        return response.payload.blockhash;
    }

    async run(context: MethodContext) {
        await this.setTokenDefinition();

        const cmd = this.getDevice().getCommands();
        const { proto, serialize } = this.params;
        const { createTransactionShimFromHex, getBlockhashHex } = await solana();
        const tx = serialize ? createTransactionShimFromHex(proto.serialized_tx) : undefined;
        const address = tx
            ? (
                  await cmd.typedCall('SolanaGetAddress', 'SolanaAddress', {
                      address_n: proto.address_n,
                      show_display: false,
                      chunkify: false,
                  })
              ).message.address
            : undefined;

        const response = await cmd.typedCall(
            'SolanaSignTx',
            ['SolanaBlockhashRequest', 'SolanaTxSignature'],
            { ...proto, serialized_tx: tx ? tx.serializeMessage() : proto.serialized_tx },
        );

        let blockhash: string | undefined;
        let signatureResponse;
        if (response.type === 'SolanaBlockhashRequest') {
            blockhash = await this.requestBlockhash(context);
            let blockhashHex;
            try {
                blockhashHex = getBlockhashHex(blockhash);
            } catch {
                throw ERRORS.TypedError('Method_InvalidParameter', 'Invalid Solana blockhash');
            }
            signatureResponse = await cmd.typedCall('SolanaBlockhash', 'SolanaTxSignature', {
                blockhash: blockhashHex,
            });
        } else {
            signatureResponse = response;
        }
        const { signature } = signatureResponse.message;

        if (tx && address) {
            if (blockhash) tx.replaceBlockhash(blockhash);
            tx.addSignature(address, signature);

            return { signature, serializedTx: tx.serialize(), blockhash };
        }

        return { signature, blockhash };
    }
}
