import { type SignVerifyOutcome, type SignVerifyPage } from '@suite-common/sign-verify';
import { Badge, HStack, SubTabs } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

const PAGES: SignVerifyPage[] = ['sign', 'verify'];

type SignVerifyTabsProps = {
    page: SignVerifyPage;
    outcome: SignVerifyOutcome;
    // Without it the open page is the only one, as when the network cannot verify.
    onPageChange?: (page: SignVerifyPage) => void;
};

export const SignVerifyTabs = ({ page, outcome, onPageChange }: SignVerifyTabsProps) => {
    const items = (onPageChange ? PAGES : [page]).map(value => ({
        value,
        label: (
            <Translation
                id={value === 'sign' ? 'signAndVerify.tabs.sign' : 'signAndVerify.tabs.verify'}
            />
        ),
    }));

    return (
        <HStack alignItems="center" justifyContent="space-between">
            <SubTabs items={items} onChange={onPageChange ?? (() => {})} value={page} />
            {outcome === 'signed' && (
                <Badge
                    icon="check"
                    label={<Translation id="signAndVerify.results.signed" />}
                    intent="brand"
                />
            )}
            {outcome === 'verified' && (
                <Badge
                    icon="check"
                    label={<Translation id="signAndVerify.results.verified" />}
                    intent="brand"
                />
            )}
            {outcome === 'failed' && (
                <Badge
                    icon="warningCircle"
                    label={<Translation id="signAndVerify.results.failed" />}
                    intent="critical"
                />
            )}
        </HStack>
    );
};
