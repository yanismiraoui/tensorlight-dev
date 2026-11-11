const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/** small counts as words, so copy that says "nine stops" follows the data */
export const inWords = (n: number): string => WORDS[n] ?? String(n)
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
