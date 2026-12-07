import { autocorrectAddress } from './bitcoinAddressValidator';

describe('autocorrectAddress', () => {
    it('lowercases uppercase bech32 BTC address', () => {
        expect(autocorrectAddress('btc', 'BC1QAFK4YHQVJ4WEP57M62DGRMUTLDUSQDE8ADH20D')).toEqual({
            corrected: 'bc1qafk4yhqvj4wep57m62dgrmutldusqde8adh20d',
            type: 'lowercase',
        });
    });

    it('lowercases uppercase bech32 LTC address', () => {
        expect(autocorrectAddress('ltc', 'LTC1Q0LQWSYYGG9FRQL6UJJFHEVFCULSXWLEDVV6YZC')).toEqual({
            corrected: 'ltc1q0lqwsyygg9frql6ujjfhevfculsxwledvv6yzc',
            type: 'lowercase',
        });
    });

    it('lowercases uppercase BCH CashAddr address', () => {
        expect(
            autocorrectAddress('bch', 'BITCOINCASH:QP3WJPA3TJLJ042Z2WV7HAHSLDGWHWY0RQ9SYWJPYY'),
        ).toEqual({
            corrected: 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
            type: 'lowercase',
        });
    });

    it('adds bitcoincash: prefix to BCH address without it', () => {
        expect(autocorrectAddress('bch', 'qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy')).toEqual({
            corrected: 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
            type: 'bchPrefix',
        });
    });

    it('adds bitcoincash: prefix and lowercases uppercase BCH address without prefix', () => {
        expect(autocorrectAddress('bch', 'QP3WJPA3TJLJ042Z2WV7HAHSLDGWHWY0RQ9SYWJPYY')).toEqual({
            corrected: 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy',
            type: 'bchPrefix',
        });
    });

    it('returns null for already-correct lowercase bech32 address', () => {
        expect(autocorrectAddress('btc', 'bc1qafk4yhqvj4wep57m62dgrmutldusqde8adh20d')).toBeNull();
    });

    it('returns null for already-correct BCH address with prefix', () => {
        expect(
            autocorrectAddress('bch', 'bitcoincash:qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy'),
        ).toBeNull();
    });

    it('returns null for non-BCH symbol even without prefix', () => {
        expect(autocorrectAddress('btc', 'qp3wjpa3tjlj042z2wv7hahsldgwhwy0rq9sywjpyy')).toBeNull();
    });

    it('does not lowercase bech32-looking address on wrong network', () => {
        expect(autocorrectAddress('ltc', 'BC1QAFK4YHQVJ4WEP57M62DGRMUTLDUSQDE8ADH20D')).toBeNull();
    });
});
