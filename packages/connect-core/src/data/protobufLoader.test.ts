import { protobufManager } from '@trezor/protobuf';
import { dict as ethereum } from '@trezor/protobuf/src/definitions/messages-ethereum_dict';

import { loadProtobufModules, warmProtobufModules } from './protobufLoader';

afterEach(() => {
    jest.restoreAllMocks();
});

describe('protobufLoader', () => {
    it('registers every definition without building it, then warms them one file per task', async () => {
        const preload = jest.spyOn(protobufManager, 'preload');

        await loadProtobufModules();

        // the warm up starts on the next task, so nothing is built when init returns
        expect(protobufManager.listFiles()).toHaveLength(23);
        expect(preload).not.toHaveBeenCalled();

        await warmProtobufModules();

        expect(preload.mock.calls.map(([fileName]) => fileName)).toEqual(
            protobufManager.listFiles(),
        );
    });

    it('serves every schema once the warm up settles, without rebuilding on lookup', async () => {
        await loadProtobufModules();
        await warmProtobufModules();

        const preload = jest.spyOn(protobufManager, 'preload');

        expect(protobufManager.findSchema('GetAddress').messageType).toBe(29);
        expect(protobufManager.findSchema('EthereumGetAddress').messageType).toBe(
            ethereum.messageType.EthereumGetAddress,
        );
        expect(preload).not.toHaveBeenCalled();
    });
});

// WARD spans two definition files. One missing from the loader still type-checks, so the WARD
// messages are looked up here, wire numbers included: a wire number comes only from the loaded
// descriptor.
describe('loadProtobufModules: the WARD message set', () => {
    beforeAll(async () => {
        await loadProtobufModules();
    });

    it.each([
        ['WardSetEntry', 2303],
        ['WardLeafAck', 2305],
        ['WardFlushQueue', 2321],
    ])('%s is registered with wire number %i', (name, wire) => {
        expect(protobufManager.findSchema(name as string).messageType).toBe(wire);
    });

    // A round trip, so the claim is not only that the descriptor is present but that it describes
    // the fields the device actually sends. `entry_key` is `bytes`, which crosses this boundary as
    // hex -- the one encoding decision in the whole message.
    it('WardLeafAck round-trips', () => {
        const entry_key = 'aa'.repeat(32);
        const { message } = protobufManager.encode('WardLeafAck', {
            entry_key,
            counter: 7,
        });

        expect(protobufManager.decode('WardLeafAck', message).message).toMatchObject({
            entry_key,
            counter: 7,
        });
    });

    // A flush is answered by the same ack. `remaining` specifically: the host drains its queue by
    // flushing while this is non-zero, so a field silently absent from the schema would strand every
    // queued change after the first.
    it('WardLeafAck round-trips a flush, remaining included', () => {
        const { message } = protobufManager.encode('WardLeafAck', {
            entry_key: 'bb'.repeat(32),
            counter: 3,
            remaining: 2,
        });

        expect(protobufManager.decode('WardLeafAck', message).message).toMatchObject({
            counter: 3,
            remaining: 2,
        });
    });

    // An empty queue: no leaf, no transition, only `remaining`. `entry_key` is optional for this.
    it('WardLeafAck round-trips an empty flush', () => {
        const { message } = protobufManager.encode('WardLeafAck', { remaining: 0 });

        expect(protobufManager.decode('WardLeafAck', message).message).toMatchObject({
            remaining: 0,
        });
    });
});
