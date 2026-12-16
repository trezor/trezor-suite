import { useDiscreetMode } from '@suite-common/discreet-mode';

import { animateToggle } from './scramble';

export const useDiscreetModeToggle = () => {
    const { isDiscreetMode, setIsDiscreetMode } = useDiscreetMode();

    const toggleDiscreetMode = () => {
        const enabled = !isDiscreetMode;
        animateToggle(enabled);
        setIsDiscreetMode(enabled);
    };

    return { isDiscreetMode, toggleDiscreetMode };
};
