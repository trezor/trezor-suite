import { Button, type ButtonProps } from '@trezor/components';
import { useAsyncClickHandler } from '@trezor/react-utils';

type OfferConfirmButtonProps = Pick<
    ButtonProps,
    'children' | 'iconRight' | 'isDisabled' | 'data-testid'
> & {
    onConfirm: () => Promise<unknown>;
};

export const OfferConfirmButton = ({
    onConfirm,
    isDisabled,
    ...props
}: OfferConfirmButtonProps) => {
    const { handleClick, disabled: isConfirming } = useAsyncClickHandler();

    return (
        <Button
            {...props}
            onClick={() => handleClick(onConfirm)}
            intent="brand"
            size="large"
            isDisabled={isDisabled || isConfirming}
            isLoading={isConfirming}
            width="100%"
        />
    );
};
