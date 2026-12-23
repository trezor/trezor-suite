export type VotingDelegationOption =
    | { type: 'abstain' }
    | { type: 'no_confidence' }
    | { type: 'everstake' }
    | { type: 'another_drep'; drepId: string }
    | { type: 'current' };
