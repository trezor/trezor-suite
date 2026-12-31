import { useCallback, useEffect, useState } from 'react';

// Confirmation clears the pending transaction even when the next deposit step cannot open yet.
export const useYieldAllowanceConfirmation = ({
    canContinue,
    onContinue,
}: {
    canContinue: boolean;
    onContinue: () => void;
}) => {
    const [isConfirmed, setIsConfirmed] = useState(false);
    const onConfirmed = useCallback(() => setIsConfirmed(true), []);

    useEffect(() => {
        if (!isConfirmed || !canContinue) return;

        setIsConfirmed(false);
        onContinue();
    }, [canContinue, isConfirmed, onContinue]);

    return { isConfirmed, onConfirmed };
};
