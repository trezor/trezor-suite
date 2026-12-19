import { useEffect, useEffectEvent } from 'react';

type UseSellTradeRequestOnMountProps = {
    requestTradeWhenRequired: () => void;
};

export const useSellTradeRequestOnMount = ({
    requestTradeWhenRequired,
}: UseSellTradeRequestOnMountProps) => {
    const runTradeRequest = useEffectEvent(() => {
        requestTradeWhenRequired();
    });

    useEffect(() => {
        runTradeRequest();
    }, []);
};
