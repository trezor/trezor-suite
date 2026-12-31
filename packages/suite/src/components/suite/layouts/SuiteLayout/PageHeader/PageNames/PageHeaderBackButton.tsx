import { Translation, useTranslation } from '@suite/intl';
import { IconButton, type IconButtonProps } from '@trezor/components';
import { CaretLeftIcon } from '@trezor/icons';

type PageHeaderBackButtonProps = Pick<IconButtonProps, 'onClick' | 'isDisabled' | 'data-testid'>;

export const PageHeaderBackButton = (props: PageHeaderBackButtonProps) => {
    const { translationString } = useTranslation();

    return (
        <IconButton
            {...props}
            icon={CaretLeftIcon}
            intent="neutral"
            priority="tertiary"
            size="large"
            aria-label={translationString('TR_BACK')}
            tooltip={{ content: <Translation id="TR_BACK" /> }}
        />
    );
};
