import { type CardanoVoteDelegation } from '@suite-common/earn-staking-common';
import { Icon, Row, Text, Tooltip } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

import { CardanoVotingDelegationName } from './CardanoVotingDelegationName';

type CardanoVotingDelegationValueProps = {
    voteDelegation: CardanoVoteDelegation | null;
    isChangeAvailable: boolean;
    votingMessageContent: string | null;
};

export const CardanoVotingDelegationValue = ({
    voteDelegation,
    isChangeAvailable,
    votingMessageContent,
}: CardanoVotingDelegationValueProps) => (
    <Tooltip content={isChangeAvailable ? null : votingMessageContent}>
        <Row alignItems="center" gap={8}>
            <Text typographyStyle="body-sm">
                <CardanoVotingDelegationName voteDelegation={voteDelegation} />
            </Text>

            {isChangeAvailable && (
                <Icon as={CaretRightIcon} size={20} intent="neutral" priority="secondary" />
            )}
        </Row>
    </Tooltip>
);
