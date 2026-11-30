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
        expect(protobufManager.listFiles()).toHaveLength(20);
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
