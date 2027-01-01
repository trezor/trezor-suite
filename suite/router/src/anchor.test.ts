import * as fixtures from './__fixtures__/anchor';
import * as anchorUtils from './anchorUtils';

describe('anchor utils', () => {
    test('getDefaultBackendType', () => {
        expect(anchorUtils.getTxAnchor('txid')).toBe('@account/transaction/txid');
    });

    it('anchors a vault row of the Earn dashboard by the vault alone', () => {
        expect(
            anchorUtils.getEarnYieldRowAnchor(
                'ethereum:1:0x58d97b57bb95320f9a05dc918aef65434969c2b2',
            ),
        ).toBe('@earn/yield/ethereum:1:0x58d97b57bb95320f9a05dc918aef65434969c2b2');
    });

    describe('isEarnYieldRowAnchor', () => {
        it.each([
            ['@earn/yield/ethereum:1:0xabc', true],
            ['@earn/yield', false],
            ['@earn/staking', false],
            ['@account/transaction/txid', false],
            [undefined, false],
        ])('%s -> %s', (anchor, expected) => {
            expect(anchorUtils.isEarnYieldRowAnchor(anchor)).toBe(expected);
        });
    });

    fixtures.findAnchorTransactionPage.forEach(f => {
        it(`findAnchorTransactionPage ${f.testName}`, () => {
            expect(
                anchorUtils.findAnchorTransactionPage(
                    f.transactions,
                    f.transactionsPerPage,
                    f.anchor,
                ),
            ).toEqual(f.result);
        });
    });
});
