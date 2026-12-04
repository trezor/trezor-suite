import { protobufManager } from '@trezor/protobuf';
import { PROTOCOL_MALFORMED, type TransportProtocol } from '@trezor/protocol';

import { error, success } from './result';
import { type AbstractApi, type AbstractApiReadError } from '../api/abstract';
import { type AsyncResultWithTypedError, type MessageResponse } from '../types';

type Receiver = () => ReturnType<AbstractApi['read']>;

type ReceiveError = AbstractApiReadError | typeof PROTOCOL_MALFORMED;

type ReceivePayload = {
    messageType: number;
    payload: Buffer;
    header: Buffer;
    length: number;
};

export async function receive<T extends Receiver>(
    receiver: T,
    protocol: TransportProtocol,
): AsyncResultWithTypedError<ReceivePayload, ReceiveError> {
    const readResult = await receiver();
    if (!readResult.success) {
        return readResult;
    }

    try {
        const data = readResult.payload;
        const { length, messageType, payload, header } = protocol.decode(readResult.payload);
        const [, chunkHeader] = protocol.getHeaders(data);

        const result: Buffer = Buffer.alloc(length);
        payload.copy(result);

        let offset = payload.length;
        while (offset < length) {
            const readResult = await receiver();
            if (!readResult.success) {
                return readResult;
            }
            const data = readResult.payload;
            const dataChunkHeader = data.subarray(0, chunkHeader.length);
            if (dataChunkHeader.compare(chunkHeader) !== 0) {
                if (header.compare(data.subarray(0, header.length)) === 0) {
                    offset = payload.length;
                    console.warn('Restart message reception');

                    continue;
                }

                throw new Error(`Unexpected chunkHeader ${dataChunkHeader.toString('hex')}`);
            }

            Buffer.from(data).copy(result, offset, chunkHeader.byteLength);
            offset += data.byteLength - chunkHeader.byteLength;
        }

        return success({ messageType, payload: result, header, length });
    } catch (e) {
        // The length only: the chunk is a part of a device message, which may hold keys or addresses.
        console.warn('Protocol decode failed', {
            error: e.message,
            length: readResult.payload.length,
        });

        return error({ code: PROTOCOL_MALFORMED, message: e.message });
    }
}

export async function receiveAndParse<T extends Receiver>(
    receiver: T,
    protocol: TransportProtocol,
): AsyncResultWithTypedError<MessageResponse, ReceiveError> {
    const readResult = await receive(receiver, protocol);
    if (!readResult.success) return readResult;

    const { messageType, payload, length } = readResult.payload;
    const message = protobufManager.decode(messageType, payload.subarray(0, length));

    return success(message);
}
