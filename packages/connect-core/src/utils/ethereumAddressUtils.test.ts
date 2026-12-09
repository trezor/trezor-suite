import { deriveEthereumAddressFromXpub } from './ethereumAddressUtils';

// Public test wallets only. The relative paths are under the xpub node at m/44'/60'/0'.
const allSeedXpub =
    'xpub6CNFa58kEQJu2hwMVoofpDEKVVSg6gfwqBqE2zHAianaUnQkrJzJJ42iLDp7Dmg2aP88qCKoFZ4jidk3tECdQuF4567NGHDfe7iBRwHxgke';

const fixtures = [
    {
        description: 'all seed (12 words), no passphrase',
        xpub: allSeedXpub,
        addresses: [
            { relativePath: [], address: '0xdA0b608bdb1a4A154325C854607c68950b4F1a34' },
            { relativePath: [0, 0], address: '0x73d0385F4d8E00C5e6504C6030F47BF6212736A8' },
            { relativePath: [0, 1], address: '0xFA01a39f8Abaeb660c3137f14A310d0b414b2A15' },
            { relativePath: [0], address: '0x1ec5C1854e3E9F1674c34D6C2Be1bf13DFc0Fd8F' },
            { relativePath: [1], address: '0x37aD67ebb8537a4788428Eda028F7Da8622E03af' },
        ],
    },
    {
        description: 'freshly generated wallet',
        xpub: 'xpub6CCPjB9QJw1E5uassF86FXh3icKkjZ4iAWXsipnd49UawAc4i3Q5dGLmCuLm1AJcStfKsrWtcB1Mr3FM4D7K6DZynQKy9K3kq9TCrXfwVd3',
        addresses: [
            { relativePath: [0, 0], address: '0xB4875373F5D4B0646296DFbd501F737189E95807' },
            { relativePath: [0, 1], address: '0x5d5954B52f8fB959C4070A753E995F99133438b2' },
            { relativePath: [0], address: '0xbd95eC48FBD9042247b43db9D3168032AE17AD80' },
            { relativePath: [1], address: '0x754f1Ca5e1DDd760c104bB11d1845DD03ABc62F6' },
        ],
    },
];

describe(deriveEthereumAddressFromXpub.name, () => {
    fixtures.forEach(({ description, xpub, addresses }) => {
        describe(description, () => {
            it.each(addresses)('derives $address at $relativePath', ({ relativePath, address }) => {
                expect(deriveEthereumAddressFromXpub(xpub, relativePath)).toBe(
                    address.toLowerCase(),
                );
            });
        });
    });

    it('throws on a hardened index', () => {
        expect(() => deriveEthereumAddressFromXpub(allSeedXpub, [0x80000000])).toThrow(
            'Hardened index cannot be derived from xpub',
        );
    });
});
