import { createZip } from './zip';

const END_RECORD_SIZE = 22;

describe(createZip.name, () => {
    it.each([
        ['ASCII text', '123456789', 0xcbf43926],
        ['text with diacritics', 'Příliš žluťoučký kůň', 0xfd961eb8],
        ['an empty file', '', 0],
    ])('writes the CRC-32 of %s to both headers', async (_description, text, expectedCrc) => {
        const content = new TextEncoder().encode(text).buffer;

        const blob = createZip([{ name: 'file.txt', content }]);

        const zip = new DataView(await blob.arrayBuffer());
        const centralHeaderOffset = zip.getUint32(zip.byteLength - END_RECORD_SIZE + 16, true);
        expect(zip.getUint32(14, true)).toBe(expectedCrc);
        expect(zip.getUint32(centralHeaderOffset + 16, true)).toBe(expectedCrc);
    });
});
