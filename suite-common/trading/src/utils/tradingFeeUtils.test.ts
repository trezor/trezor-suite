import { getTradingReusableFeePerUnit } from './tradingFeeUtils';
import { type TradingComposedTransactionInfo } from '../reducers/tradingCommonReducer';

type Composed = NonNullable<TradingComposedTransactionInfo['composed']>;

describe('getTradingReusableFeePerUnit', () => {
    it('rounds the bitcoin rate down so the same fee still fits', () => {
        const composed: Composed = { fee: '443', bytes: 518, feePerByte: '0.86' };

        expect(getTradingReusableFeePerUnit('bitcoin', composed)).toBe('0.85');
    });

    it('keeps a rate that needs no rounding', () => {
        const composed: Composed = { fee: '259', bytes: 518, feePerByte: '0.5' };

        expect(getTradingReusableFeePerUnit('bitcoin', composed)).toBe('0.5');
    });

    it('falls back to feePerByte when the size is unknown', () => {
        const composed: Composed = { fee: '', feePerByte: '0.85' };

        expect(getTradingReusableFeePerUnit('bitcoin', composed)).toBe('0.85');
    });

    it('returns feePerByte for other networks', () => {
        const composed: Composed = { fee: '21000000000000', bytes: 1, feePerByte: '1.5' };

        expect(getTradingReusableFeePerUnit('ethereum', composed)).toBe('1.5');
    });
});
