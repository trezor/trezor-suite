import { protobufManager } from '@trezor/protobuf';

import { loadProtobufModules } from './protobufLoader';

/**
 * WHAT THIS GUARDS. `loadProtobufModules` names every generated definition module one by one, and
 * WARD is spread across TWO of them -- shared types and the messages of WARD over this
 * connection. A file missing from that list
 * still TYPE-CHECKS perfectly, because the types come from `definitions/index.ts` while the
 * descriptors come from this list: the failure surfaces at runtime, as a wire message that cannot
 * be decoded, which is the most expensive way to find out.
 *
 * So the assertion is deliberately about the REGISTRY rather than about behaviour: each message is
 * looked up and, where it has one, its wire number is checked. A wire number is the one property no
 * amount of nearby code can supply -- it comes from `MessageType` in `messages.proto` -- so getting
 * it back proves the descriptor really was loaded rather than something similarly-named being
 * found.
 */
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
