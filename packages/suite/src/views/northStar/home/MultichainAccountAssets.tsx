import styled from 'styled-components';

import { MultichainAssetRow } from '../common/MultichainAssetRow';
import { type MultichainAssetKey } from '../multichainAccounts/multichainAccountTypes';

const STAGGERED_ROW_COUNT = 8;
const STAGGER_STEP_MS = 30;

// The first rows fade in one after another; the rest appear with the last of them, so a long
// account does not keep the user waiting.
const FadeIn = styled.div<{ $order: number }>`
    @media (prefers-reduced-motion: no-preference) {
        animation: north-star-asset-in 200ms ease-out both;
        animation-delay: ${({ $order }) =>
            Math.min($order, STAGGERED_ROW_COUNT - 1) * STAGGER_STEP_MS}ms;
    }

    @keyframes north-star-asset-in {
        from {
            opacity: 0;
            transform: translateY(4px);
        }

        to {
            opacity: 1;
            transform: none;
        }
    }
`;

type MultichainAccountAssetsProps = {
    assetKeys: readonly MultichainAssetKey[];
};

export const MultichainAccountAssets = ({ assetKeys }: MultichainAccountAssetsProps) => (
    <div data-testid="@north-star/account-assets">
        {assetKeys.map((assetKey, order) => (
            <FadeIn key={assetKey} $order={order}>
                <MultichainAssetRow assetKey={assetKey} />
            </FadeIn>
        ))}
    </div>
);
