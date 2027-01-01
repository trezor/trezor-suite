import { type BitcoinFeeRateTransaction, getBitcoinFeeRate } from './getBitcoinFeeRate';

// P2WPKH spend: 196 bytes serialized, 113 virtual bytes.
const SEGWIT_TX_HEX =
    '010000000001014533a3bc1e039bd787656068e135aaee10aee95a64776bfc047ee6a7c1ebdd2f0000000000ffffffff0160ea0000000000001976a914851a33a5ef0d4279bd5854949174e2c65b1d450088ac02473044022039725bb7291a14dd182dafdeaf3ea0d5c05c34f4617ccbaa46522ca913995c4e02203b170d072ed2e489e7424ad96d8fa888deb530be2d4c5d9aaddf111a7efdb2d3012321038de63cf582d058a399a176825c045672d5ff8ea25b64d28d4375dcdb14c02b2bac00000000';

// Zcash v5 mainnet transaction, which the bitcoin transaction parser can't read.
const ZCASH_V5_TX_HEX =
    '050000800a27a726b4d0d6c200000000eec51900039d2930ca9eb368cb7ebd6b89266ec6f5b75d42458bac66d5878bc19ea073af6b5e0000006b48304502210081ee275d9dc37ad245a3f76eebb005a2e35e69077e6eb2245bf948558871bbc80220474d32efc3d5510953952447d8ecd42e64c946f245d6a044de3182860ce5de7b0121030165aa2d2874f5a7f3c03c9da89c54df5c5d95f2ae70c4a23f693fae0aed326fffffffff172c5ad595f8f05eb30a95e0521908deda5479612afcc30e32e74b02c43afb07b50000006a473044022037cfc85b6be72e5a49a3e8e48317a3f943708835902bfc9c8e940bebd02cd5f9022019a73ea16397240b0d7b3c6381ba7c07796c7beb5d0a21ce482a8790a43af0980121032145fe947eb7743f1ba06b4ec56d399ba13b4d0ca0b31c954645002533b96c34ffffffff172c5ad595f8f05eb30a95e0521908deda5479612afcc30e32e74b02c43afb071c0000006a4730440220662021210062a8e8769a4f167e4b13a836368797f2cd3d3575b7a14759fd5f12022067c0aeb8d8f02d1dcbed5a77b3d1bb79b4725aa2d66a9737ce7b81c2f1f77138012103e2d22122b2b55a34c3de05fb10e3080c06987b6926ad94f502aa9f7c76a5e18cffffffff02e0fc2b01000000001976a914b266783b60b230af4014b28c521179bd151322a088ac2327cb09000000001976a91452c8909040222e956beca8bcb76a8de671e1d42888ac000000';

const getBitcoinFeeRateCases: {
    description: string;
    tx: Partial<BitcoinFeeRateTransaction>;
    expected: string;
}[] = [
    {
        description: 'divides the fee by the vsize reported by the backend',
        tx: { vsize: 113 },
        expected: '10',
    },
    {
        description: 'divides the fee by the vsize of the transaction hex',
        tx: { hex: SEGWIT_TX_HEX },
        expected: '10',
    },
    {
        description: 'falls back to the serialized size without vsize or hex',
        tx: {},
        expected: '6',
    },
    {
        description: 'falls back to the serialized size for an unparsable hex',
        tx: { hex: 'deadbeef' },
        expected: '6',
    },
    {
        description: 'falls back to the serialized size for a zcash transaction hex',
        tx: { hex: ZCASH_V5_TX_HEX },
        expected: '6',
    },
];

describe('getBitcoinFeeRate', () => {
    it.each(getBitcoinFeeRateCases)('$description', ({ tx, expected }) => {
        expect(getBitcoinFeeRate({ fee: '1130', details: { size: 196 }, ...tx })).toBe(expected);
    });
});
