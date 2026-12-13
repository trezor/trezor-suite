import styled, { css } from 'styled-components';

import { Spinner } from '../Spinner/Spinner';
import type { SpinnerSize } from '../Spinner/Spinner';

const LoaderCell = styled.div<{ $size: number; $isLoading: boolean }>`
    width: ${({ $size }) => 1.5 * $size}px;
    transition: opacity 0.25s ease-out;

    ${({ $isLoading }) =>
        $isLoading
            ? css`
                  transition-delay: 0s;
              `
            : css`
                  transition-delay: 2.5s;
                  opacity: 0;
              `}

    svg {
        fill: ${({ theme }) => theme.contentBrand};
    }
`;

const getSpinnerVariant = (isLoading: boolean, isSuccessful: boolean) => {
    if (isLoading) {
        return 'loading';
    }

    return isSuccessful ? 'success' : 'error';
};

export type LoadingContentSpinnerProps = {
    isLoading: boolean;
    isSuccessful: boolean;
    isVisible: boolean;
    size: SpinnerSize;
};

export const LoadingContentSpinner = ({
    isLoading,
    isSuccessful,
    isVisible,
    size,
}: LoadingContentSpinnerProps) => (
    <LoaderCell $isLoading={isLoading} $size={size}>
        {isVisible && (
            <Spinner
                size={size}
                isDisabled
                data-testid="@loading-content/loader"
                variant={getSpinnerVariant(isLoading, isSuccessful)}
                hasStartAnimation
            />
        )}
    </LoaderCell>
);
