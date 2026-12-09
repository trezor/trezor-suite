import { Translation } from '@suite/intl';
import { Row, TextButton } from '@trezor/components';
import { CaretDownIcon, CaretRightIcon } from '@trezor/icons';

type HiddenAccountsToggleProps = {
    hiddenAccountCount: number;
    isExpanded: boolean;
    onToggle: () => void;
};

export const HiddenAccountsToggle = ({
    hiddenAccountCount,
    isExpanded,
    onToggle,
}: HiddenAccountsToggleProps) => (
    <Row padding={{ horizontal: 8, top: 8 }}>
        <TextButton
            size="small"
            intent="neutral"
            priority="secondary"
            iconLeft={isExpanded ? CaretDownIcon : CaretRightIcon}
            onClick={onToggle}
            data-testid="@account-menu/hidden-accounts-toggle"
        >
            <Translation id="TR_HIDDEN_ACCOUNTS" values={{ count: hiddenAccountCount }} />
        </TextButton>
    </Row>
);
