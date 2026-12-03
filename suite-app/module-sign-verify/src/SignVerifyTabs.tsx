import { Translation } from '@suite/intl';
import { type SignVerifyPage } from '@suite-common/sign-verify';
import { Box, Tabs } from '@trezor/components';

type SignVerifyTabsProps = {
    page: SignVerifyPage;
    hasVerify: boolean;
    onPageChange: (page: SignVerifyPage) => void;
};

export const SignVerifyTabs = ({ page, hasVerify, onPageChange }: SignVerifyTabsProps) => (
    <Box margin={{ bottom: 20 }}>
        <Tabs activeItemId={page} size="large">
            <Tabs.Item
                id="sign"
                onClick={() => onPageChange('sign')}
                data-testid="@sign-verify/navigation/sign"
            >
                <Translation id="TR_SIGN" />
            </Tabs.Item>
            {hasVerify && (
                <Tabs.Item
                    id="verify"
                    onClick={() => onPageChange('verify')}
                    data-testid="@sign-verify/navigation/verify"
                >
                    <Translation id="TR_VERIFY" />
                </Tabs.Item>
            )}
        </Tabs>
    </Box>
);
