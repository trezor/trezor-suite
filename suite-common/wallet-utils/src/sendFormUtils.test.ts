import { type FieldErrors } from 'react-hook-form';

import { getNetwork, networksCollection } from '@suite-common/wallet-config';
import { ETH_CONTRACT_CALL_BACKUP_GAS_LIMIT } from '@suite-common/wallet-constants';
import { type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type FeeLevel, type TokenInfo } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    calculateMax,
    calculateTotal,
    calculateTotalGasCost,
    findComposeErrors,
    findScannedToken,
    getAmountValidationResult,
    getBaseFeePerGasFromLevels,
    getBitcoinComposeOutputs,
    getCryptoAmountWithReserve,
    getCryptoMaxAmountWithReserve,
    getCustomFeeWarning,
    getExternalComposeOutput,
    getGasLimitWithBuffer,
    getLowestFeeFromLevels,
    hasValidationErrors,
    isAmountWithinNetworkReserve,
    isCustomFeeBelowLowestLevel,
    isMaxFeePerGasBelowBaseFee,
} from './sendFormUtils';

const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');

describe('sendForm utils', () => {
    it('calculateTotal', () => {
        const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
        expect(calculateTotal('1', '2')).toEqual('3');
        expect(calculateTotal('a', '2')).toEqual('0');
        expect(spy).toHaveBeenCalledTimes(1);
        // @ts-expect-error: args are not a string
        expect(calculateTotal(null, null)).toEqual('0');
        expect(spy).toHaveBeenCalledTimes(2);
        spy.mockRestore();
    });

    it('calculateMax', () => {
        const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
        expect(calculateMax('2', '1')).toEqual('1');
        expect(calculateMax('2', '3')).toEqual('0');
        expect(calculateMax('a', '3')).toEqual('0');
        expect(spy).toHaveBeenCalledTimes(1);
        expect(calculateMax('2', 'a')).toEqual('0');
        expect(spy).toHaveBeenCalledTimes(2);
        // @ts-expect-error: args are not a string
        expect(calculateMax(null, null)).toEqual('0');
        expect(spy).toHaveBeenCalledTimes(3);
        spy.mockRestore();
    });

    it('findComposeErrors', () => {
        expect(findComposeErrors({})).toEqual([]);
        // @ts-expect-error: params
        expect(findComposeErrors(null)).toEqual([]);
        // @ts-expect-error: params
        expect(findComposeErrors(true)).toEqual([]);
        // @ts-expect-error: params
        expect(findComposeErrors(1)).toEqual([]);
        // @ts-expect-error: params
        expect(findComposeErrors('A')).toEqual([]);

        expect(findComposeErrors({ someField: { type: 'validate' } })).toEqual([]);
        expect(findComposeErrors({ someField: { type: 'compose' } })).toEqual(['someField']);
        expect(
            findComposeErrors({
                someField: { type: 'validate' },
                // @ts-expect-error: should not fail TODO
                outputs: [
                    { amount: { type: 'compose' }, address: { type: 'validate' } },
                    { amount: { type: 'validate' }, address: { type: 'compose' } },
                ],
                topLevelField: { type: 'compose' },
                // @ts-expect-error: params
                invalidFieldNull: null,
                // @ts-expect-error: params
                invalidFieldBool: true,
                // @ts-expect-error: params
                invalidFieldNumber: 1,
                // @ts-expect-error: params
                invalidFieldString: 'A',
                // should fail?
                invalidFieldEmpty: {},
                // @ts-expect-error: params
                invalidArray: [null, true, 1, 'A', {}],
            }),
        ).toEqual(['outputs.0.amount', 'outputs.1.address', 'topLevelField']);
    });

    it.each<{ description: string; errors: FieldErrors<FormState>; expected: boolean }>([
        { description: 'no errors', errors: {}, expected: false },
        {
            description: 'only compose errors',
            errors: { outputs: [{ amount: { type: 'compose' } }], feeLimit: { type: 'compose' } },
            expected: false,
        },
        {
            description: 'an invalid address next to a compose error',
            errors: { outputs: [{ amount: { type: 'compose' }, address: { type: 'validate' } }] },
            expected: true,
        },
        {
            description: 'a top level validation error',
            errors: { feePerUnit: { type: 'validate' } },
            expected: true,
        },
    ])('hasValidationErrors: $description', ({ errors, expected }) => {
        expect(hasValidationErrors(errors)).toBe(expected);
    });

    it('getBitcoinComposeOutputs', () => {
        // @ts-expect-error: invalid params
        expect(getBitcoinComposeOutputs(null, 'btc')).toEqual([]);
        // @ts-expect-error: invalid params
        expect(getBitcoinComposeOutputs(true, 'btc')).toEqual([]);
        // @ts-expect-error: invalid params
        expect(getBitcoinComposeOutputs(1, 'btc')).toEqual([]);
        // @ts-expect-error: invalid params
        expect(getBitcoinComposeOutputs('A', 'btc')).toEqual([]);

        expect(getBitcoinComposeOutputs({ outputs: [] }, btcSymbol)).toEqual([]);

        let outputs: any[] = [
            null,
            {},
            { type: 'payment', amount: '' },
            { type: 'payment', amount: '1' },
        ];
        expect(getBitcoinComposeOutputs({ outputs }, btcSymbol)).toEqual([
            { type: 'payment-noaddress', amount: '100000000' },
        ]);
        expect(getBitcoinComposeOutputs({ outputs }, btcSymbol, true)).toEqual([
            { type: 'payment-noaddress', amount: '1' },
        ]);

        outputs = [
            { type: 'payment', amount: '' },
            { type: 'payment', amount: '1', address: 'A' },
            { type: 'payment', amount: '1' },
            { type: 'payment', amount: '2' },
            { type: 'payment', amount: '', fiat: '1' },
            { type: 'opreturn' },
            { type: 'opreturn', dataHex: '' },
            { type: 'opreturn', dataHex: 'deadbeef' },
        ];
        expect(
            getBitcoinComposeOutputs(
                {
                    setMaxOutputId: 2,
                    outputs,
                },
                btcSymbol,
            ),
        ).toEqual([
            { type: 'payment', amount: '100000000', address: 'A' },
            { type: 'send-max-noaddress' },
            { type: 'payment-noaddress', amount: '200000000' },
            { type: 'opreturn', dataHex: 'deadbeef' },
        ]);

        outputs = [{ type: 'payment', amount: '' }];
        expect(
            getBitcoinComposeOutputs(
                {
                    setMaxOutputId: 0,
                    outputs,
                },
                btcSymbol,
            ),
        ).toEqual([{ type: 'send-max-noaddress' }]);

        outputs = [{ type: 'payment', amount: '', address: 'A' }];
        expect(
            getBitcoinComposeOutputs(
                {
                    setMaxOutputId: 0,
                    outputs,
                },
                btcSymbol,
            ),
        ).toEqual([{ type: 'send-max', address: 'A' }]);

        // edge case, final Output are changed to not-final
        outputs = [
            { type: 'payment', amount: '', address: 'A' },
            { type: 'payment', amount: '1', address: 'B' },
        ];
        expect(getBitcoinComposeOutputs({ outputs }, btcSymbol)).toEqual([
            { type: 'payment-noaddress', amount: '100000000', address: 'B' },
        ]);

        // edge case, final Output are changed to not-final
        outputs = [
            { type: 'payment', amount: '', address: 'A' },
            { type: 'payment', amount: '', address: 'B' },
        ];
        expect(
            getBitcoinComposeOutputs(
                {
                    setMaxOutputId: 1,
                    outputs,
                },
                btcSymbol,
            ),
        ).toEqual([{ type: 'send-max-noaddress', address: 'B' }]);

        outputs = [
            { type: 'payment', amount: '', address: 'A' },
            { type: 'payment', amount: '1' },
        ];
        expect(getBitcoinComposeOutputs({ outputs }, btcSymbol)).toEqual([
            { type: 'payment-noaddress', amount: '100000000' },
        ]);
    });

    it.each([
        ['eth', '0xdAC17F958D2ee523a2206206994597C13D831ec7', true],
        ['sol', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', false],
        ['trx', 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', false],
        ['xlm', 'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN', false],
    ])('findScannedToken on %s', (symbol, contract, isCaseIgnored) => {
        const token = { contract } as TokenInfo;
        const account = mockWalletAccount({ symbol: asNetworkSymbol(symbol), tokens: [token] });

        expect(findScannedToken(account, contract)).toBe(token);
        expect(findScannedToken(account, contract.toLowerCase())).toBe(
            isCaseIgnored ? token : undefined,
        );
        expect(findScannedToken(account, undefined)).toBeUndefined();
    });

    it('getExternalComposeOutput', () => {
        // @ts-expect-error: invalid params
        expect(getExternalComposeOutput(null)).toEqual(undefined);
        // @ts-expect-error: invalid params
        expect(getExternalComposeOutput(true)).toEqual(undefined);
        // @ts-expect-error: invalid params
        expect(getExternalComposeOutput(1)).toEqual(undefined);
        // @ts-expect-error: invalid params
        expect(getExternalComposeOutput('A')).toEqual(undefined);
        expect(
            // @ts-expect-error: invalid params
            getExternalComposeOutput({ outputs: [null] }),
        ).toEqual(undefined);
        expect(
            // @ts-expect-error: invalid params
            getExternalComposeOutput({ outputs: [1] }),
        ).toEqual(undefined);
        expect(
            // @ts-expect-error: invalid params
            getExternalComposeOutput({ outputs: ['A'] }),
        ).toEqual(undefined);
        expect(
            // @ts-expect-error: invalid params
            getExternalComposeOutput({ outputs: [{}] }),
        ).toEqual(undefined);

        const OUTPUT: any = {
            type: 'payment',
        };

        const EthAccount = mockWalletAccount({
            symbol: ethSymbol,
            tokens: [
                {
                    standard: 'ERC20',
                    contract: 'A',
                    symbol: 'A',
                    decimals: 2,
                    name: 'A',
                },
                {
                    standard: 'ERC20',
                    contract: 'B',
                    symbol: 'B',
                    decimals: 6,
                    name: 'B',
                },
            ],
        });
        const EthNetwork = getNetwork('eth');
        const XrpNetwork = getNetwork('xrp');

        expect(getExternalComposeOutput({ outputs: [] }, EthAccount, EthNetwork)).toEqual(
            undefined,
        );

        expect(
            getExternalComposeOutput(
                { outputs: [{ ...OUTPUT, address: 'A' }] },
                EthAccount,
                EthNetwork,
            ),
        ).toEqual(undefined);

        expect(
            getExternalComposeOutput(
                { outputs: [{ ...OUTPUT, amount: '1' }] },
                EthAccount,
                EthNetwork,
            ),
        ).toEqual({
            decimals: 18,
            output: { type: 'payment-noaddress', amount: '1000000000000000000' },
            tokenInfo: undefined,
        });

        expect(
            getExternalComposeOutput(
                { outputs: [{ ...OUTPUT, address: 'A', amount: '1' }] },
                EthAccount,
                EthNetwork,
            ),
        ).toEqual({
            decimals: 18,
            output: { type: 'payment', address: 'A', amount: '1000000000000000000' },
            tokenInfo: undefined,
        });

        expect(
            getExternalComposeOutput(
                { outputs: [{ ...OUTPUT, amount: '' }], setMaxOutputId: 0 },
                EthAccount,
                EthNetwork,
            ),
        ).toEqual({
            decimals: 18,
            output: { type: 'send-max-noaddress' },
            tokenInfo: undefined,
        });

        expect(
            getExternalComposeOutput(
                { outputs: [{ ...OUTPUT, address: 'A', amount: '1' }], setMaxOutputId: 0 },
                EthAccount,
                EthNetwork,
            ),
        ).toEqual({
            decimals: 18,
            output: { type: 'send-max', address: 'A', amount: '1000000000000000000' },
            tokenInfo: undefined,
        });

        expect(
            getExternalComposeOutput(
                { outputs: [{ ...OUTPUT, address: 'A', amount: '1', token: 'A' }] },
                EthAccount,
                EthNetwork,
            ),
        ).toEqual({
            decimals: 2,
            output: { type: 'payment', address: 'A', amount: '100' },
            tokenInfo: EthAccount.tokens![0],
        });

        expect(
            getExternalComposeOutput(
                { outputs: [{ ...OUTPUT, amount: '1' }] },
                EthAccount,
                XrpNetwork,
            ),
        ).toEqual({
            decimals: 6,
            output: { type: 'payment-noaddress', amount: '1000000' },
            tokenInfo: undefined,
        });

        expect(
            getExternalComposeOutput(
                { outputs: [{ ...OUTPUT, address: 'A', amount: '0', token: 'A' }] },
                EthAccount,
                EthNetwork,
                '1', // already formatted
            ),
        ).toEqual({
            decimals: 2,
            output: { type: 'payment', address: 'A', amount: '1' },
            tokenInfo: EthAccount.tokens![0],
        });

        // A named input composes to the address it resolved to. That address is what gets signed
        // and what the device shows, so it has to be the one the review screen reads back.
        const ENS_NAME = 'vitalik.eth';
        const RESOLVED_ADDRESS = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

        expect(
            getExternalComposeOutput(
                {
                    outputs: [
                        {
                            ...OUTPUT,
                            address: ENS_NAME,
                            resolvedAddress: RESOLVED_ADDRESS,
                            amount: '1',
                        },
                    ],
                },
                EthAccount,
                EthNetwork,
            ),
        ).toEqual({
            decimals: 18,
            output: {
                type: 'payment',
                address: RESOLVED_ADDRESS,
                amount: '1000000000000000000',
            },
            tokenInfo: undefined,
        });

        expect(
            getExternalComposeOutput(
                {
                    setMaxOutputId: 0,
                    outputs: [
                        {
                            ...OUTPUT,
                            address: ENS_NAME,
                            resolvedAddress: RESOLVED_ADDRESS,
                            amount: '1',
                        },
                    ],
                },
                EthAccount,
                EthNetwork,
            ),
        ).toEqual({
            decimals: 18,
            output: {
                type: 'send-max',
                address: RESOLVED_ADDRESS,
                amount: '1000000000000000000',
            },
            tokenInfo: undefined,
        });
    });

    it('calculateTotalGasCost', () => {
        expect(calculateTotalGasCost()).toEqual('0');
        expect(calculateTotalGasCost('', '')).toEqual('0');
        expect(calculateTotalGasCost('1', '')).toEqual('0');
        expect(calculateTotalGasCost('0', '1')).toEqual('0');
        // @ts-expect-error invalid params
        expect(calculateTotalGasCost({}, {})).toEqual('0');
        // @ts-expect-error invalid params
        expect(calculateTotalGasCost(() => {}, {})).toEqual('0');
        // @ts-expect-error invalid params
        expect(calculateTotalGasCost(null, true)).toEqual('0');
        expect(calculateTotalGasCost('1', '2')).toEqual('2');
    });

    describe('getAmountValidationResult', () => {
        describe('should test bitcoin without tokens', () => {
            const btcAccount = mockWalletAccount({
                symbol: btcSymbol,
                tokens: undefined,
                balance: '1000000000', // 10 BTC
                availableBalance: '10000000', // 0.1 BTC
            });

            it('returns ok when amount is within available balance', () => {
                expect(getAmountValidationResult({ amount: '0.05', account: btcAccount })).toEqual({
                    type: 'ok',
                });

                expect(getAmountValidationResult({ amount: '0.1', account: btcAccount })).toEqual({
                    type: 'ok',
                });
            });

            it('returns not_enough when amount exceeds available balance', () => {
                expect(getAmountValidationResult({ amount: '0.11', account: btcAccount })).toEqual({
                    type: 'not_enough',
                });
            });
        });

        describe('should test ripple (with reserve)', () => {
            const rippleAccount = mockWalletAccount(
                {
                    symbol: asNetworkSymbol('xrp'),
                    tokens: undefined,
                    balance: '10000000', // 10 XRP
                    availableBalance: '9000000', // 9 XRP
                },
                { misc: { reserve: '1000000' } },
            );

            it('returns reserve when amount is above available but below total balance', () => {
                expect(
                    getAmountValidationResult({ amount: '9.9', account: rippleAccount }),
                ).toEqual({
                    type: 'reserve',
                    reserve: '1',
                });
            });

            it('returns not_enough when amount exceeds total balance', () => {
                expect(getAmountValidationResult({ amount: '10', account: rippleAccount })).toEqual(
                    { type: 'not_enough' },
                );
            });
        });

        describe('should test stellar (with reserve)', () => {
            const stellarAccount = mockWalletAccount(
                {
                    symbol: asNetworkSymbol('xlm'),
                    balance: '100000000', // 10 XLM
                    availableBalance: '95000000', // 9.5 XLM
                },
                { misc: { reserve: '5000000', baseReserve: '5000000' } },
            );

            it('returns reserve when amount exceeds available but below total', () => {
                expect(
                    getAmountValidationResult({ amount: '9.9', account: stellarAccount }),
                ).toEqual({
                    type: 'reserve',
                    reserve: '0.5',
                });
            });

            it('returns not_enough when amount exceeds total balance', () => {
                expect(
                    getAmountValidationResult({ amount: '10', account: stellarAccount }),
                ).toEqual({ type: 'not_enough' });
            });
        });

        describe('should test token balances', () => {
            const tokenAccount = mockWalletAccount({
                symbol: ethSymbol,
                balance: '0',
                availableBalance: '0',
                tokens: [
                    {
                        contract: '0xabc',
                        balance: '200',
                        decimals: 18,
                        standard: 'ERC20',
                    },
                ],
            });

            it('returns ok when amount is within token balance', () => {
                expect(
                    getAmountValidationResult({
                        amount: '150',
                        account: tokenAccount,
                        contractAddress: '0xabc',
                    }),
                ).toEqual({ type: 'ok' });
            });

            it('returns not_enough when amount exceeds token balance', () => {
                expect(
                    getAmountValidationResult({
                        amount: '250',
                        account: tokenAccount,
                        contractAddress: '0xabc',
                    }),
                ).toEqual({ type: 'not_enough' });
            });
        });
    });
    describe(getLowestFeeFromLevels.name, () => {
        it('should return lowest fee from levels, excluding the custom', () => {
            const levels = [
                { label: 'custom', feePerUnit: '1' },
                { label: 'low', feePerUnit: '300' },
                { label: 'normal', feePerUnit: '500' },
                { label: 'high', feePerUnit: '999' },
            ] as FeeLevel[];
            expect(getLowestFeeFromLevels(levels)).toEqual(new BigNumber('300'));
        });
        it('should return NaN from empty fee levels', () => {
            expect(getLowestFeeFromLevels([])).toEqual(new BigNumber(NaN));
        });
        it('should compare the requested field, skipping levels without it', () => {
            const levels = [
                { label: 'custom', feePerUnit: '20', maxFeePerGas: '1' },
                { label: 'low', feePerUnit: '20', maxFeePerGas: '30' },
                { label: 'normal', feePerUnit: '20' },
                { label: 'high', feePerUnit: '20', maxFeePerGas: '90' },
            ] as FeeLevel[];
            expect(getLowestFeeFromLevels(levels, 'maxFeePerGas')).toEqual(new BigNumber('30'));
        });
    });

    describe(isCustomFeeBelowLowestLevel.name, () => {
        const legacyLevels = [
            { label: 'custom', feePerUnit: '1' },
            { label: 'low', feePerUnit: '300' },
            { label: 'normal', feePerUnit: '500' },
            { label: 'high', feePerUnit: '999' },
        ] as FeeLevel[];

        const eip1559Levels = [
            { label: 'low', feePerUnit: '20', maxFeePerGas: '30', maxPriorityFeePerGas: '1' },
            { label: 'normal', feePerUnit: '20', maxFeePerGas: '50', maxPriorityFeePerGas: '2' },
            { label: 'high', feePerUnit: '20', maxFeePerGas: '90', maxPriorityFeePerGas: '3' },
            { label: 'custom', feePerUnit: '0' },
        ] as FeeLevel[];

        describe('legacy levels', () => {
            it('should be false when the custom fee matches the lowest level', () => {
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '300' }, legacyLevels)).toBe(
                    false,
                );
            });

            it('should be false when the custom fee is above the lowest level', () => {
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '301' }, legacyLevels)).toBe(
                    false,
                );
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '999' }, legacyLevels)).toBe(
                    false,
                );
            });

            it('should be true only once the custom fee drops under the lowest level', () => {
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '299' }, legacyLevels)).toBe(true);
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '0' }, legacyLevels)).toBe(true);
            });

            it('should ignore the custom level when picking the threshold', () => {
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '2' }, legacyLevels)).toBe(true);
            });

            it('should be false for a blank or non-numeric fee', () => {
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '' }, legacyLevels)).toBe(false);
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: 'abc' }, legacyLevels)).toBe(
                    false,
                );
            });

            it('should be false when there are no levels to compare against', () => {
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '1' }, [])).toBe(false);
            });
        });

        describe('EIP-1559 levels', () => {
            it('should compare maxFeePerGas against the lowest level, not feePerUnit', () => {
                expect(
                    isCustomFeeBelowLowestLevel(
                        { feePerUnit: '20', maxFeePerGas: '29' },
                        eip1559Levels,
                    ),
                ).toBe(true);
                expect(
                    isCustomFeeBelowLowestLevel(
                        { feePerUnit: '20', maxFeePerGas: '30' },
                        eip1559Levels,
                    ),
                ).toBe(false);
            });

            it('should not be swayed by feePerUnit, which the form never edits here', () => {
                expect(
                    isCustomFeeBelowLowestLevel(
                        { feePerUnit: '0', maxFeePerGas: '90' },
                        eip1559Levels,
                    ),
                ).toBe(false);
            });

            it('should still warn when a non-custom level lacks maxFeePerGas', () => {
                const partialLevels = [
                    { label: 'low', feePerUnit: '20', maxFeePerGas: '30' },
                    { label: 'normal', feePerUnit: '20' },
                    { label: 'high', feePerUnit: '20', maxFeePerGas: '90' },
                ] as FeeLevel[];
                expect(
                    isCustomFeeBelowLowestLevel(
                        { feePerUnit: '20', maxFeePerGas: '29' },
                        partialLevels,
                    ),
                ).toBe(true);
            });

            it('should be false when maxFeePerGas is blank or missing', () => {
                expect(isCustomFeeBelowLowestLevel({ feePerUnit: '20' }, eip1559Levels)).toBe(
                    false,
                );
                expect(
                    isCustomFeeBelowLowestLevel(
                        { feePerUnit: '20', maxFeePerGas: '' },
                        eip1559Levels,
                    ),
                ).toBe(false);
            });
        });
    });

    describe(getCustomFeeWarning.name, () => {
        const levels = [
            { label: 'low', feePerUnit: '20', maxFeePerGas: '30', baseFeePerGas: '25' },
            { label: 'normal', feePerUnit: '20', maxFeePerGas: '50', baseFeePerGas: '25' },
            { label: 'custom', feePerUnit: '0' },
        ] as FeeLevel[];

        const legacyLevels = [
            { label: 'low', feePerUnit: '300' },
            { label: 'normal', feePerUnit: '500' },
        ] as FeeLevel[];

        it('should not warn at or above the lowest level', () => {
            expect(getCustomFeeWarning({ feePerUnit: '20', maxFeePerGas: '30' }, levels)).toBe(
                undefined,
            );
            expect(getCustomFeeWarning({ feePerUnit: '20', maxFeePerGas: '50' }, levels)).toBe(
                undefined,
            );
        });

        it('should warn about the lowest level between it and the base fee', () => {
            expect(getCustomFeeWarning({ feePerUnit: '20', maxFeePerGas: '29' }, levels)).toBe(
                'belowLowestLevel',
            );
            expect(getCustomFeeWarning({ feePerUnit: '20', maxFeePerGas: '25' }, levels)).toBe(
                'belowLowestLevel',
            );
        });

        it('should escalate to the base fee once below it', () => {
            expect(getCustomFeeWarning({ feePerUnit: '20', maxFeePerGas: '24' }, levels)).toBe(
                'belowBaseFee',
            );
            expect(getCustomFeeWarning({ feePerUnit: '20', maxFeePerGas: '0' }, levels)).toBe(
                'belowBaseFee',
            );
        });

        it('should stay quiet for a blank max fee', () => {
            expect(getCustomFeeWarning({ feePerUnit: '20', maxFeePerGas: '' }, levels)).toBe(
                undefined,
            );
            expect(getCustomFeeWarning({ feePerUnit: '20' }, levels)).toBe(undefined);
        });

        it('should fall back to the level comparison without a base fee', () => {
            expect(getCustomFeeWarning({ feePerUnit: '299' }, legacyLevels)).toBe(
                'belowLowestLevel',
            );
            expect(getCustomFeeWarning({ feePerUnit: '300' }, legacyLevels)).toBe(undefined);
        });
    });

    describe(getBaseFeePerGasFromLevels.name, () => {
        it('should read the base fee from the first level', () => {
            const levels = [
                { label: 'low', feePerUnit: '20', maxFeePerGas: '30', baseFeePerGas: '25' },
                { label: 'custom', feePerUnit: '0' },
            ] as FeeLevel[];
            expect(getBaseFeePerGasFromLevels(levels)).toBe('25');
        });

        it('should be undefined for legacy or empty levels', () => {
            expect(
                getBaseFeePerGasFromLevels([{ label: 'low', feePerUnit: '300' }] as FeeLevel[]),
            ).toBe(undefined);
            expect(getBaseFeePerGasFromLevels([])).toBe(undefined);
        });
    });

    describe(isMaxFeePerGasBelowBaseFee.name, () => {
        it('should be true only strictly below the base fee', () => {
            expect(isMaxFeePerGasBelowBaseFee('0.2', '0.3')).toBe(true);
            expect(isMaxFeePerGasBelowBaseFee('0.3', '0.3')).toBe(false);
            expect(isMaxFeePerGasBelowBaseFee('0.4', '0.3')).toBe(false);
        });

        it('should compare numerically, not as strings', () => {
            expect(isMaxFeePerGasBelowBaseFee('9', '10')).toBe(true);
            expect(isMaxFeePerGasBelowBaseFee('100', '20')).toBe(false);
        });

        it('should be false for a blank or non-numeric max fee', () => {
            expect(isMaxFeePerGasBelowBaseFee('', '0.3')).toBe(false);
            expect(isMaxFeePerGasBelowBaseFee('abc', '0.3')).toBe(false);
        });
    });

    describe('getCryptoAmountWithReserve', () => {
        const NETWORKS_WITH_RESERVE = networksCollection.filter(
            network => !!network.nativeTokenReserve,
        );
        const NETWORKS_WITHOUT_RESERVE = networksCollection.filter(
            network => !network.nativeTokenReserve,
        );

        it.each(NETWORKS_WITHOUT_RESERVE)(
            'should return unchanged amount for %s (networks without reserve)',
            network => {
                const balance = '100';
                const amount = '95';
                const fee = '10';

                const adjustedAmount = getCryptoAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: undefined,
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: true,
                });

                expect(adjustedAmount).toBe(amount);
            },
        );

        it.each(NETWORKS_WITH_RESERVE)(
            'should return unchanged amount for %s when network reserve is not enabled',
            network => {
                const balance = '100';
                const amount = '95';
                const fee = '10';

                const adjustedAmount = getCryptoAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: undefined,
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: false,
                });

                expect(adjustedAmount).toBe(amount);
            },
        );

        it.each(NETWORKS_WITH_RESERVE)(
            'should return unchanged amount for %s (tokens)',
            network => {
                const balance = '100';
                const amount = '95';
                const fee = '10';

                const adjustedAmount = getCryptoAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: '0x123',
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: true,
                });

                expect(adjustedAmount).toBe(amount);
            },
        );

        it.each(NETWORKS_WITH_RESERVE)(
            'should return unchanged amount when amount is less than balance - reserve - fee',
            network => {
                const amount = '10';
                const fee = '10';

                const reserve = network.nativeTokenReserve;
                expect(reserve).toBeDefined();

                const balance = new BigNumber(amount)
                    .plus(reserve ?? '0')
                    .plus(fee)
                    .plus('1')
                    .toString();

                const adjustedAmount = getCryptoAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: undefined,
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: true,
                });

                expect(adjustedAmount).toBe(amount);
            },
        );

        it.each(NETWORKS_WITH_RESERVE)(
            'should return adjusted amount when amount is greater than balance - reserve - fee',
            network => {
                const balance = '100';
                const fee = '10';

                const reserve = network.nativeTokenReserve;
                expect(reserve).toBeDefined();

                const amount = new BigNumber(balance)
                    .minus(reserve ?? '0')
                    .minus(fee)
                    .plus('1')
                    .toString();

                const adjustedAmount = getCryptoAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: undefined,
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: true,
                });

                expect(adjustedAmount).toBe(
                    new BigNumber(balance)
                        .minus(reserve ?? '0')
                        .minus(fee)
                        .toString(),
                );
            },
        );

        it.each(NETWORKS_WITH_RESERVE)(
            'should return zero when account balance is less than reserve + fee',
            network => {
                const balance = '10';
                const amount = '5';

                const reserve = network.nativeTokenReserve;
                expect(reserve).toBeDefined();

                const fee = new BigNumber(balance)
                    .minus(reserve ?? '0')
                    .plus('1')
                    .toString();

                const adjustedAmount = getCryptoAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: undefined,
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: true,
                });

                expect(adjustedAmount).toBe('0');
            },
        );
    });

    describe('getCryptoMaxAmountWithReserve', () => {
        const NETWORKS_WITH_RESERVE = networksCollection.filter(
            network => !!network.nativeTokenReserve,
        );
        const NETWORKS_WITHOUT_RESERVE = networksCollection.filter(
            network => !network.nativeTokenReserve,
        );

        it.each(NETWORKS_WITHOUT_RESERVE)(
            'should return unchanged amount for %s (networks without reserve)',
            network => {
                const balance = '100';
                const amount = '95';
                const fee = '10';

                const adjustedAmount = getCryptoMaxAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: undefined,
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: true,
                });

                expect(adjustedAmount).toBe(amount);
            },
        );

        it.each(NETWORKS_WITH_RESERVE)(
            'should return unchanged amount when network reserve is not enabled',
            network => {
                const balance = '100';
                const amount = '95';
                const fee = '10';

                const adjustedAmount = getCryptoMaxAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: undefined,
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: false,
                });

                expect(adjustedAmount).toBe(amount);
            },
        );

        it.each(NETWORKS_WITH_RESERVE)(
            'should return unchanged amount for %s (tokens)',
            network => {
                const balance = '100';
                const amount = '95';
                const fee = '10';

                const adjustedAmount = getCryptoMaxAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: '0x123',
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: true,
                });

                expect(adjustedAmount).toBe(amount);
            },
        );

        it.each(NETWORKS_WITH_RESERVE)(
            'should return adjusted amount when amount is greater than balance - reserve - fee',
            network => {
                const balance = '100';
                const fee = '10';

                const reserve = network.nativeTokenReserve;
                expect(reserve).toBeDefined();

                const amount = new BigNumber(balance)
                    .minus(reserve ?? '0')
                    .minus(fee)
                    .plus('1')
                    .toString();

                const adjustedAmount = getCryptoMaxAmountWithReserve({
                    symbol: network.symbol,
                    contractAddress: undefined,
                    balance,
                    amount,
                    fee,
                    isNetworkReserveEnabled: true,
                });

                expect(adjustedAmount).toBe(
                    new BigNumber(balance)
                        .minus(reserve ?? '0')
                        .minus(fee)
                        .toString(),
                );
            },
        );
    });

    describe('isAmountWithinNetworkReserve', () => {
        it('should treat empty amount as zero', () => {
            expect(
                isAmountWithinNetworkReserve({
                    reserve: '1',
                    balance: '10',
                    fee: '2',
                    amount: '',
                }),
            ).toBe(true);
        });

        it('should return false when amount exceeds maximum spendable amount', () => {
            expect(
                isAmountWithinNetworkReserve({
                    reserve: '1',
                    balance: '10',
                    fee: '2',
                    amount: '8.00000001',
                }),
            ).toBe(false);
        });
    });

    describe('getGasLimitWithBuffer', () => {
        it('adds a buffer on top of the estimate so a state change before mining does not run it out of gas', () => {
            expect(getGasLimitWithBuffer('130000')).toBe('156000');
        });

        it('rounds the buffered limit up to a whole unit of gas', () => {
            expect(getGasLimitWithBuffer('21001')).toBe('25202');
        });

        it('accepts the hex gas limit that a dApp request carries', () => {
            expect(getGasLimitWithBuffer('0x6a92')).toBe('32739');
        });

        it('falls back to the contract call backup limit when the backend could not estimate', () => {
            expect(getGasLimitWithBuffer(undefined)).toBe(ETH_CONTRACT_CALL_BACKUP_GAS_LIMIT);
        });

        it('falls back to the backup limit rather than signing a zero gas limit', () => {
            expect(getGasLimitWithBuffer('0')).toBe(ETH_CONTRACT_CALL_BACKUP_GAS_LIMIT);
        });
    });
});
