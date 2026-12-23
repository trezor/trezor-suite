import styled from 'styled-components';

import { Translation } from '@suite/intl';
import { Tabs, commonFocusStyles } from '@trezor/components';

const TabButton = styled.button`
    display: block;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    cursor: inherit;

    &:focus-visible {
        ${commonFocusStyles}
    }
`;

type HomePortfolioTabsProps = {
    showAccounts: boolean;
    onChange: (show: boolean) => void;
};

export const HomePortfolioTabs = ({ showAccounts, onChange }: HomePortfolioTabsProps) => (
    <Tabs activeItemId={showAccounts ? 'accounts' : 'assets'} hasBorder>
        <Tabs.Item id="assets" onClick={() => onChange(false)} data-testid="@dashboard/assets-tab">
            <TabButton type="button" aria-pressed={!showAccounts}>
                <Translation id="TR_GLOBAL_RECEIVE_ASSETS_TAB" />
            </TabButton>
        </Tabs.Item>
        <Tabs.Item
            id="accounts"
            onClick={() => onChange(true)}
            data-testid="@dashboard/accounts-tab"
        >
            <TabButton type="button" aria-pressed={showAccounts}>
                <Translation id="TR_ACCOUNTS_AND_FOLDERS" />
            </TabButton>
        </Tabs.Item>
    </Tabs>
);
