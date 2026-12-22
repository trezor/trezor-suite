import { getHeaderLayout } from './headerLayout';

const dynamicHeader = {
    hasSideActionHost: true,
    hasLeftIcon: false,
    hasRightIcon: true,
    isRightIconInline: false,
    hasContent: false,
    isCollapsible: true,
};

describe('getHeaderLayout', () => {
    it('releases the empty row and floats the compact title without shifting the list', () => {
        expect(getHeaderLayout(dynamicHeader)).toEqual({
            isRightIconGrouped: true,
            isCollapsed: true,
            isFloating: true,
            hasReservedIconSpace: false,
        });
        expect(getHeaderLayout({ ...dynamicHeader, hasContent: true })).toEqual({
            isRightIconGrouped: true,
            isCollapsed: false,
            isFloating: true,
            hasReservedIconSpace: false,
        });
    });

    it('retains the group when a short viewport moves actions back inline', () => {
        expect(getHeaderLayout({ ...dynamicHeader, hasSideActionHost: false })).toEqual({
            isRightIconGrouped: true,
            isCollapsed: false,
            isFloating: false,
            hasReservedIconSpace: true,
        });
    });

    it('leaves a pinned action in the header', () => {
        expect(getHeaderLayout({ ...dynamicHeader, isRightIconInline: true })).toEqual({
            isRightIconGrouped: false,
            isCollapsed: false,
            isFloating: false,
            hasReservedIconSpace: true,
        });
    });

    it('reserves the inline row while the unstaking timer is being prepared', () => {
        const layout = getHeaderLayout({
            ...dynamicHeader,
            hasRightIcon: false,
            isRightIconInline: true,
        });
        expect(layout.isCollapsed).toBe(false);
    });

    it('preserves custom left content even when the right action moves', () => {
        expect(getHeaderLayout({ ...dynamicHeader, hasLeftIcon: true })).toEqual({
            isRightIconGrouped: true,
            isCollapsed: false,
            isFloating: false,
            hasReservedIconSpace: true,
        });
    });
});
