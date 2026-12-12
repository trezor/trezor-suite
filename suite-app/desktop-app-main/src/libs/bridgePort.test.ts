import { isCodesignBuild } from '@trezor/env-utils';

import { DEFAULT_BRIDGE_PORT, getBridgePort } from './bridgePort';

jest.mock('@trezor/env-utils', () => ({
    ...jest.requireActual('@trezor/env-utils'),
    isCodesignBuild: jest.fn(),
}));

const originalArgv = process.argv;

describe(getBridgePort.name, () => {
    afterEach(() => {
        process.argv = originalArgv;
    });

    describe('in a build that is not codesigned', () => {
        beforeEach(() => {
            jest.mocked(isCodesignBuild).mockReturnValue(false);
        });

        it('uses the default port without the switch', () => {
            process.argv = ['electron', '--automation-tools'];

            expect(getBridgePort()).toBe(DEFAULT_BRIDGE_PORT);
        });

        it('uses the port with --automation-tools', () => {
            process.argv = ['electron', '--automation-tools', '--bridge-port=21338'];

            expect(getBridgePort()).toBe(21338);
        });

        it('ignores the switch without --automation-tools', () => {
            process.argv = ['electron', '--bridge-port=21338'];

            expect(getBridgePort()).toBe(DEFAULT_BRIDGE_PORT);
        });

        it.each(['', 'abc', '21338x', '-1', '0', '65536', '123456', '2.5'])(
            'ignores %p, which is not a port',
            value => {
                process.argv = ['electron', '--automation-tools', `--bridge-port=${value}`];

                expect(getBridgePort()).toBe(DEFAULT_BRIDGE_PORT);
            },
        );
    });

    describe('in a codesigned build', () => {
        beforeEach(() => {
            jest.mocked(isCodesignBuild).mockReturnValue(true);
        });

        it('ignores the switch even with --automation-tools', () => {
            process.argv = ['electron', '--automation-tools', '--bridge-port=21338'];

            expect(getBridgePort()).toBe(DEFAULT_BRIDGE_PORT);
        });
    });
});
