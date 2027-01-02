import { Button, type ButtonProps } from '@trezor/components';
import { CaretDownIcon } from '@trezor/icons';

type AssetSelectButtonProps = Pick<
    ButtonProps,
    'children' | 'onClick' | 'isDisabled' | 'isLoading' | 'data-testid'
>;

export const AssetSelectButton = (props: AssetSelectButtonProps) => (
    <Button
        {...props}
        intent="neutral"
        priority="secondary"
        iconRight={CaretDownIcon}
        flex="0 0 auto"
    />
);
