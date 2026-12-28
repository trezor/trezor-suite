import { NorthStarAccountPage, useLayout } from '@trezor/suite';

/** The page of one multi-chain account. It is reachable only with the North Star layout on. */
export const MultichainAccountPage = () => {
    useLayout('Account');

    return <NorthStarAccountPage />;
};
