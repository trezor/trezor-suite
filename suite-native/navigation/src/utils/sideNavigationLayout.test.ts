import {
    ACTION_STEP,
    SIDE_BUTTON_SIZE,
    TAB_BAR_HEIGHT,
    TAB_BOTTOM_MARGIN,
    getSideNavigationLayout,
} from './sideNavigationLayout';

describe('Duo side navigation', () => {
    it('moves actions up with the status indicators when unfolding into landscape', () => {
        const outer = getSideNavigationLayout(false, 678);
        const inner = getSideNavigationLayout(true, 669);

        expect(outer.actionTop).toBeGreaterThanOrEqual(152 + 12);
        expect(inner.actionTop).toBeGreaterThanOrEqual(100 + 12);
        expect(inner.actionTop).toBeLessThan(outer.actionTop);
    });

    it.each([
        { isLandscape: false, height: 678 },
        { isLandscape: true, height: 669 },
    ])(
        'keeps all three account actions clear of five tabs at $height pt',
        ({ isLandscape, height }) => {
            const layout = getSideNavigationLayout(isLandscape, height);
            const lastActionBottom = layout.actionTop + 2 * ACTION_STEP + SIDE_BUTTON_SIZE;
            const firstTabTop = height - TAB_BOTTOM_MARGIN - TAB_BAR_HEIGHT;

            expect(layout.hasRoomForTools).toBe(true);
            expect(firstTabTop - lastActionBottom).toBeGreaterThanOrEqual(8);
        },
    );

    it('moves tools inline first when banners take up space on the outer display', () => {
        expect(getSideNavigationLayout(false, 630).hasRoomForTools).toBe(true);
        expect(getSideNavigationLayout(false, 629)).toMatchObject({
            hasRoom: true,
            hasRoomForTools: false,
        });
        expect(getSideNavigationLayout(false, 569).hasRoom).toBe(false);
    });
});
