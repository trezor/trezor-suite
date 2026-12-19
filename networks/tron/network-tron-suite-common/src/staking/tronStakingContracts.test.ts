import { MessagesSchema as PROTO } from '@trezor/protobuf';

import {
    buildFreezeBalanceV2Contract,
    buildUnfreezeBalanceV2Contract,
    buildVoteWitnessContract,
    buildWithdrawBalanceContract,
    buildWithdrawExpireUnfreezeContract,
    tronResourceTypeToCode,
} from './tronStakingContracts';

const OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';
const REPRESENTATIVE_A_HEX = '414ce8225c8ea6c8e1e0a483132211610c765fc6df';
const REPRESENTATIVE_B_HEX = '414e4e68d51df137837ffda057af5efc587e01aac0';

describe(tronResourceTypeToCode.name, () => {
    it('maps the resource types to the protobuf codes', () => {
        expect(tronResourceTypeToCode('bandwidth')).toBe(PROTO.TronResourceCode.BANDWIDTH);
        expect(tronResourceTypeToCode('energy')).toBe(PROTO.TronResourceCode.ENERGY);
    });
});

describe('the staking contracts', () => {
    it('freezes a balance for a resource', () => {
        expect(
            buildFreezeBalanceV2Contract({
                ownerHex: OWNER_HEX,
                balance: 100_000_000,
                resourceType: 'bandwidth',
            }),
        ).toEqual({
            type: 'FreezeBalanceV2Contract',
            parameter: { value: { owner_address: OWNER_HEX, balance: 100_000_000, resource: 0 } },
        });
    });

    it('unfreezes a balance of a resource', () => {
        expect(
            buildUnfreezeBalanceV2Contract({
                ownerHex: OWNER_HEX,
                balance: 500_000_000,
                resourceType: 'energy',
            }),
        ).toEqual({
            type: 'UnfreezeBalanceV2Contract',
            parameter: { value: { owner_address: OWNER_HEX, balance: 500_000_000, resource: 1 } },
        });
    });

    it('votes with one entry per representative', () => {
        expect(
            buildVoteWitnessContract({
                ownerHex: OWNER_HEX,
                votes: [
                    { addressHex: REPRESENTATIVE_A_HEX, count: 600 },
                    { addressHex: REPRESENTATIVE_B_HEX, count: 400 },
                ],
            }),
        ).toEqual({
            type: 'VoteWitnessContract',
            parameter: {
                value: {
                    owner_address: OWNER_HEX,
                    votes: [
                        { address: REPRESENTATIVE_A_HEX, count: 600 },
                        { address: REPRESENTATIVE_B_HEX, count: 400 },
                    ],
                },
            },
        });
    });

    it('withdraws the expired unfreezes and the voting reward with the owner alone', () => {
        expect(buildWithdrawExpireUnfreezeContract({ ownerHex: OWNER_HEX })).toEqual({
            type: 'WithdrawExpireUnfreezeContract',
            parameter: { value: { owner_address: OWNER_HEX } },
        });
        expect(buildWithdrawBalanceContract({ ownerHex: OWNER_HEX })).toEqual({
            type: 'WithdrawBalanceContract',
            parameter: { value: { owner_address: OWNER_HEX } },
        });
    });
});
