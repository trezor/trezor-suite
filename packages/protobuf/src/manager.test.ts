import { fileDesc } from '@bufbuild/protobuf/codegenv2';

import { dict as bitcoin } from './definitions/messages-bitcoin_dict';
import { dict as common } from './definitions/messages-common_dict';
import { dict as management } from './definitions/messages-management_dict';
import { dict as options } from './definitions/options_dict';
import { ProtobufManager } from './manager';

jest.mock('@bufbuild/protobuf/codegenv2', () => {
    const actual = jest.requireActual('@bufbuild/protobuf/codegenv2');

    return { ...actual, fileDesc: jest.fn(actual.fileDesc) };
});

const fileDescMock = fileDesc as unknown as jest.Mock;

beforeEach(() => {
    fileDescMock.mockClear();
});

describe('ProtobufManager', () => {
    it('only registers definitions on load and builds them on first use', () => {
        const manager = ProtobufManager();
        manager.load([options, common, management]);

        expect(fileDescMock).not.toHaveBeenCalled();
        expect(manager.listFiles()).toEqual(['options', 'common', 'management']);

        expect(manager.findSchema('Initialize').messageType).toBe(0);

        // management + its options dependency, nothing else
        expect(fileDescMock).toHaveBeenCalledTimes(2);
    });

    it('builds a file once, however many schemas are looked up', () => {
        const manager = ProtobufManager();
        manager.load([options, common]);
        manager.findSchema('Success');
        manager.findSchema('Failure');
        manager.findSchema(3);
        manager.load([options, common]);

        expect(fileDescMock).toHaveBeenCalledTimes(2);
    });

    it('resolves a dependency registered by a later load call', () => {
        const manager = ProtobufManager();
        manager.load(common);

        // not validated at load time, so a partial registration is safe
        expect(() => manager.findSchema('Success')).toThrow(
            'Protobuf definition options must be loaded',
        );

        manager.load(options);
        expect(manager.findSchema('Success')).toEqual(
            expect.objectContaining({ messageType: 2, messageName: 'Success' }),
        );
    });

    it('encodes and decodes without an explicit preload', () => {
        const manager = ProtobufManager();
        manager.load([options, common]);

        const encoded = manager.encode('Success', { message: 'hello' });
        expect(manager.decode(encoded.messageType, encoded.message).message).toEqual({
            message: 'hello',
        });
    });

    it('preloads every registered definition, dependencies first', () => {
        const manager = ProtobufManager();
        manager.load([bitcoin, common, management, options]);
        manager.preload();

        expect(fileDescMock).toHaveBeenCalledTimes(4);
        expect(manager.findSchema('GetAddress').messageType).toBe(29);
        expect(fileDescMock).toHaveBeenCalledTimes(4);
    });

    it('resolves an id shared with `wire_type` aliases to the aliased message', () => {
        const manager = ProtobufManager();
        manager.load([bitcoin, common, management, options]);

        // `TxAck` and its six aliases (`TxAckInput`, `TxAckPrevExtraData`, ...) share id 22
        expect(manager.findSchema(22)).toEqual(
            expect.objectContaining({ messageName: 'TxAck', messageType: 22 }),
        );
        expect(manager.findSchema('TxAckInput').messageType).toBe(22);
    });

    it('does not take an inherited property for a message or an enum', () => {
        const manager = ProtobufManager();
        manager.load([bitcoin, common, management, options]);

        expect(() => manager.findSchema('constructor')).toThrow('Schema constructor not found');
        expect(() => manager.encode('toString', {})).toThrow('Schema toString not found');
        expect(manager.findEnum('toString')).toBeUndefined();
    });
});
