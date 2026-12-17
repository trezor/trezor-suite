import { computeBandwidthFeeLevel } from './bandwidthFee';

describe(computeBandwidthFeeLevel.name, () => {
    it('returns zero fee when free bandwidth covers the transaction', () => {
        const result = computeBandwidthFeeLevel({
            availableStakedBandwidth: 0,
            availableFreeBandwidth: 300,
            bytes: 300,
        });
        expect(result.feePerTx).toBe('0');
    });

    it('charges the per-byte price when no bandwidth covers the transaction', () => {
        const result = computeBandwidthFeeLevel({
            availableStakedBandwidth: 0,
            availableFreeBandwidth: 0,
            bytes: 300,
        });
        expect(result.feePerTx).toBe('300000');
    });

    it('new account: free bandwidth is not accepted — charges the flat create-account fee', () => {
        // The network refuses free bandwidth for account-creating transfers and burns
        // the flat 0.1 TRX `getCreateAccountFee` instead of the per-byte price.
        const result = computeBandwidthFeeLevel({
            availableStakedBandwidth: 0,
            availableFreeBandwidth: 600,
            bytes: 300,
            isNewAccount: true,
        });
        expect(result.feePerTx).toBe('100000');
    });

    it('new account: staked bandwidth covers the transaction — zero fee', () => {
        const result = computeBandwidthFeeLevel({
            availableStakedBandwidth: 300,
            availableFreeBandwidth: 0,
            bytes: 300,
            isNewAccount: true,
        });
        expect(result.feePerTx).toBe('0');
    });

    it('new account: insufficient staked bandwidth — charges the flat create-account fee', () => {
        const result = computeBandwidthFeeLevel({
            availableStakedBandwidth: 100,
            availableFreeBandwidth: 0,
            bytes: 300,
            isNewAccount: true,
        });
        expect(result.feePerTx).toBe('100000');
    });
});
