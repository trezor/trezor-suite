import { type ReactNode, useEffect, useState } from 'react';

import styled, { css } from 'styled-components';

import { LoadingContentSpinner } from './LoadingContentSpinner';
import type { SpinnerSize } from '../Spinner/Spinner';

const LoadingWrapper = styled.div`
    display: flex;
    align-items: center;
`;

const ContentCell = styled.div<{ $size: number; $isLoading: boolean }>`
    transition: transform 0.25s ease-out;
    transform: translateX(-${({ $size }) => 1.5 * $size}px);

    ${({ $isLoading }) =>
        $isLoading
            ? css`
                  transition-delay: 0s;
                  transform: none;
              `
            : css`
                  transition-delay: 2.5s;
              `}
`;

export type LoadingContentProps = {
    children: ReactNode;
    isLoading?: boolean;
    size?: SpinnerSize;
    isSuccessful?: boolean;
    isLoadingPositionReversed?: boolean;
    /**
     * If true, `children` will slide to the right when loading starts and are initially placed at -{size}px.
     */
    slideContent?: boolean;
};

export const LoadingContent = ({
    children,
    isLoading = false,
    size = 24,
    isSuccessful = true,
    isLoadingPositionReversed = false,
    slideContent = true,
}: LoadingContentProps) => {
    const [isSpinnerVisible, setIsSpinnerVisible] = useState(false);

    // To make sure the start animation is visible at the beginning
    useEffect(() => {
        if (isLoading) {
            setIsSpinnerVisible(true);
        }
    }, [isLoading]);

    return (
        <LoadingWrapper data-component="LoadingContent">
            {!isLoadingPositionReversed && (
                <LoadingContentSpinner
                    isLoading={isLoading}
                    isSuccessful={isSuccessful}
                    isVisible={isSpinnerVisible}
                    size={size}
                />
            )}
            {slideContent ? (
                <ContentCell $isLoading={isLoading} $size={size}>
                    {children}
                </ContentCell>
            ) : (
                children
            )}
            {isLoadingPositionReversed && (
                <LoadingContentSpinner
                    isLoading={isLoading}
                    isSuccessful={isSuccessful}
                    isVisible={isSpinnerVisible}
                    size={size}
                />
            )}
        </LoadingWrapper>
    );
};
