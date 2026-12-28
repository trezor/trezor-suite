import { downloadTextFile } from './downloadTextFile';

const readBlobText = (blob: Blob) =>
    new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsText(blob);
    });

describe('downloadTextFile', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('saves text with half of an emoji', async () => {
        // jsdom implements neither of them
        URL.createObjectURL = jest.fn(() => 'blob:log');
        URL.revokeObjectURL = jest.fn();
        const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation();

        downloadTextFile('label \ud83d end', 'log.txt');

        const blob = jest.mocked(URL.createObjectURL).mock.calls[0]?.[0] as Blob;
        const link = click.mock.contexts[0];
        expect(link).toMatchObject({ href: 'blob:log', download: 'log.txt' });
        expect(await readBlobText(blob)).toBe('label \ufffd end');
    });
});
