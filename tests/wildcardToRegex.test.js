const { wildcardToRegex } = require('../assets/js/database.js');

describe('wildcardToRegex', () => {
  test('returns empty string for empty input', () => {
    expect(wildcardToRegex('')).toBe('');
  });

  test('passes through a plain word unchanged', () => {
    expect(wildcardToRegex('apple')).toBe('apple');
  });

  test('converts . wildcard to any non-space character', () => {
    expect(wildcardToRegex('a.b')).toBe('a[^ ]b');
  });

  test('converts * wildcard to any sequence of characters', () => {
    expect(wildcardToRegex('a*b')).toBe('a.*b');
  });

  test('converts leading and trailing quotes to start/end anchors', () => {
    expect(wildcardToRegex('"start')).toBe('^start');
    expect(wildcardToRegex('end"')).toBe('end$');
    expect(wildcardToRegex('"both"')).toBe('^both$');
  });

  test('escapes regex metacharacters', () => {
    const specialChars = '\\^$|?+()[]{}';
    const expectedEscaped = '\\\\\\^\\$\\|\\?\\+\\(\\)\\[\\]\\{\\}';
    expect(wildcardToRegex(specialChars)).toBe(expectedEscaped);
  });

  test('handles combined wildcards and anchors', () => {
    expect(wildcardToRegex('a.b*c"')).toBe('a[^ ]b.*c$');
  });

  test('prevents regex injection via classes, groups, and quantifiers', () => {
    expect(wildcardToRegex('[a-z]')).toBe('\\[a-z\\]');
    expect(wildcardToRegex('(a|b)')).toBe('\\(a\\|b\\)');
    expect(wildcardToRegex('a+')).toBe('a\\+');
    expect(wildcardToRegex('a?')).toBe('a\\?');
    expect(wildcardToRegex('a{3}')).toBe('a\\{3\\}');
  });

  test('keeps quotes in the middle as literals', () => {
    expect(wildcardToRegex('a"b')).toBe('a"b');
    expect(wildcardToRegex('"a"b')).toBe('^a"b');
    expect(wildcardToRegex('a"b"')).toBe('a"b$');
  });
});
