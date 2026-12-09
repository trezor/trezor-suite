export const simplifyJSON = (object: any) =>
    JSON.stringify(object, null, 2)
        .replace(/[{}",[\]]/g, '')
        .replace(/^\s{2}/gm, '')
        .replace(/\n\s*\n/gm, '\n')
        .trim();
