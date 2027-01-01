export { MockedFormatterProvider } from './MockedFormatterProvider';

const maskGlyph = /[Ⰰ-Ⱞ𐊀-𐊜𐊠-𐋐𐌀-𐌟𐌭-𐌯]/u;
export const maskedAmount = new RegExp(`${maskGlyph.source}{3,6}`, 'u');
export const maskedNumber = new RegExp(`^${maskedAmount.source}$`, 'u');
export const maskedDollars = new RegExp(`^[$]${maskedAmount.source}$`, 'u');
export const maskedRatio = new RegExp(`^${maskedAmount.source}/${maskedAmount.source}$`, 'u');
