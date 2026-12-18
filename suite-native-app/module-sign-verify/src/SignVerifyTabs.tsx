import { type SignVerifyPage } from '@suite-common/sign-verify';
import { SubTabs } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type SignVerifyTabsProps = {
    page: SignVerifyPage;
    hasVerify: boolean;
    onPageChange: (page: SignVerifyPage) => void;
};

export const SignVerifyTabs = ({ page, hasVerify, onPageChange }: SignVerifyTabsProps) => {
    const pages: SignVerifyPage[] = hasVerify ? ['sign', 'verify'] : ['sign'];
    const items = pages.map(value => ({
        value,
        label: (
            <Translation
                id={value === 'sign' ? 'signAndVerify.tabs.sign' : 'signAndVerify.tabs.verify'}
            />
        ),
    }));

    return <SubTabs items={items} onChange={onPageChange} value={page} />;
};
