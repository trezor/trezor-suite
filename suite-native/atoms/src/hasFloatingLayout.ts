import { isLiquidGlassAvailable } from './LiquidGlass/isLiquidGlassAvailable';

// Tabs, screen headers and screen footers float over the content instead of taking
// layout space, which ships only together with Liquid Glass.
export const hasFloatingLayout = isLiquidGlassAvailable;
