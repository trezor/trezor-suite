import { Translation } from '@suite/intl';
import { type SignVerifyOutcome, type SignVerifyPage } from '@suite-common/sign-verify';
import { Box, Row, Tabs } from '@trezor/components';

import { OutcomeBadge } from './OutcomeBadge';

const TABS_LABEL_BOTTOM_SPACE = 10;

type SignVerifyTabsProps = {
    page: SignVerifyPage;
    outcome: SignVerifyOutcome;
    // Without it the open page is the only one, as when the network cannot verify.
    onPageChange?: (page: SignVerifyPage) => void;
};

export const SignVerifyTabs = ({ page, outcome, onPageChange }: SignVerifyTabsProps) => (
    <Box position={{ type: 'relative' }} margin={{ bottom: 20 }}>
        <Tabs activeItemId={page} size="large">
            <Tabs.Item
                id="sign"
                onClick={() => onPageChange?.('sign')}
                data-testid="@sign-verify/navigation/sign"
            >
                <Translation id="TR_SIGN" />
            </Tabs.Item>
            {onPageChange && (
                <Tabs.Item
                    id="verify"
                    onClick={() => onPageChange('verify')}
                    data-testid="@sign-verify/navigation/verify"
                >
                    <Translation id="TR_VERIFY" />
                </Tabs.Item>
            )}
        </Tabs>
        {outcome !== 'idle' && (
            <Row
                position={{
                    type: 'absolute',
                    top: 0,
                    right: 0,
                    bottom: TABS_LABEL_BOTTOM_SPACE,
                }}
            >
                <OutcomeBadge outcome={outcome} />
            </Row>
        )}
    </Box>
);
