import { type PageName, type Route, suiteRoutes } from '@suite/router';
import { hasOwn } from '@trezor/utils';

/** Returns the page that renders a route: its own, or its parent's for a nested route. */
export const resolveRouteComponentName = (
    routeName: Route['name'] | undefined,
    components: Record<PageName, unknown>,
): PageName | undefined => {
    // hasOwn takes only declared keys, and a route name may have no page.
    const pages: Partial<Record<Route['name'], unknown>> = components;
    const hasPage = (name: Route['name']): name is PageName => hasOwn(pages, name);

    if (!routeName) return undefined;
    if (hasPage(routeName)) return routeName;

    const route = suiteRoutes.find(r => r.name === routeName);
    if (!route?.isNestedRoute) return undefined;

    const parent = suiteRoutes.find(
        r => r.hasNestedRoutes && route.pattern.startsWith(`${r.pattern}/`),
    );

    return parent && hasPage(parent.name) ? parent.name : undefined;
};
