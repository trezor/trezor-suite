// A path separator: a slash or backslash, also URL-encoded (%2F, %5C).
const SEPARATOR = String.raw`(?:[/\\]|%2[Ff]|%5[Cc])`;

// The username runs until the next separator, quote or bracket. Not empty, so an already redacted [*] stays as it is.
const USERNAME = String.raw`(?:(?!%2[Ff]|%5[Cc])[^"'[\]/\\])+`;

/**
 * From paths like /Users/username/, /home/username/, C:\Users\username\, C:\\Users\\username\\,
 * /C:/Users/user%20name/ or %2FUsers%2Fusername%2F,
 * this matches the home directory with its separators (/Users/, \home\, \Users\\, %2FUsers%2F…) as first group
 * and text (supposed to be a username) before the next separator (or special character not allowed in username)
 * as second group.
 */
export const startOfUserPathRegex = new RegExp(
    `(${SEPARATOR}(?:[Uu]sers|[Hh]ome)${SEPARATOR}{1,4})(${USERNAME})`,
    'g',
);

export const redactUserPathFromString = (text: string) =>
    text.replace(startOfUserPathRegex, '$1[*]');
