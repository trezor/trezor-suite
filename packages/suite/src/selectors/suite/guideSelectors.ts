import { type RegionsRootState, selectIsRegionRestricted } from '@suite/regions';
import { type GuideCategory } from '@suite-common/suite-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { type GuideState } from '#src/reducers/suite/guideState';
import { getNodeById } from '#src/utils/suite/guide';

export type GuideRootState = {
    guide: GuideState;
};

export const selectIsGuideOpen = (state: GuideRootState) => state.guide.open;
export const selectGuideView = (state: GuideRootState) => state.guide.view;
export const selectGuideWidth = (state: GuideRootState) => state.guide.width;

const createMemoizedSelector = createWeakMapSelector.withTypes<GuideRootState & RegionsRootState>();

const excludeEarnPromotions = (category: GuideCategory): GuideCategory => ({
    ...category,
    children: category.children
        .filter(({ id }) => id !== '/earn/staking' && id !== '/earn/yield/deposit-stablecoins.md')
        .map(child => (child.type === 'category' ? excludeEarnPromotions(child) : child)),
});

export const selectGuideIndexNode = createMemoizedSelector(
    [state => state.guide.indexNode, selectIsRegionRestricted],
    (index, isRestricted) => (index && isRestricted ? excludeEarnPromotions(index) : index),
);

// Resolve against the visible index in case the region changed with a category or article open.
export const selectGuideCurrentNode = createMemoizedSelector(
    [state => state.guide.currentNode, selectGuideIndexNode],
    (node, index) => (node && index ? (getNodeById(node.id, index) ?? null) : null),
);

export const selectVisibleGuideView = (state: GuideRootState & RegionsRootState) => {
    const view = selectGuideView(state);

    if ((view === 'GUIDE_CATEGORY' || view === 'GUIDE_ARTICLE') && !selectGuideCurrentNode(state)) {
        return 'GUIDE_DEFAULT';
    }

    return view;
};
