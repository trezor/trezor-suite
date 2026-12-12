import { Translation } from '@suite/intl';
import { Icon, Row, Text, Tooltip } from '@trezor/components';
import { IdentificationCardIcon } from '@trezor/icons';

export const KycRequiredLabel = () => (
    <Tooltip content={<Translation id="TR_TRADING_KYC_REQUIRED" />} placement="bottom" isUnderlined>
        <Text color="contentWarning" typographyStyle="body-sm">
            <Row gap={4}>
                <Icon as={IdentificationCardIcon} color="contentWarning" size={12} />
                <Translation id="TR_TRADING_KYC_POLICY" />
            </Row>
        </Text>
    </Tooltip>
);
