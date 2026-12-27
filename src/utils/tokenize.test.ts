import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { splitAtAnchor, stripMarkdown, tokenize } from './tokenize';
import { TextProcessor } from '../services/TextProcessor';

describe('tokenize', () => {
  it('keeps accented letters whole', () => {
    expect(tokenize('Héllo, naïve café!')).toEqual(['Héllo', 'naïve', 'café']);
  });

  it('keeps contractions with straight or curly apostrophes, decimals and prices', () => {
    expect(tokenize("Don't it’s 3.14, $35 and 20%.")).toEqual(["Don't", 'it’s', '3.14', '$35', 'and', '20%']);
  });

  it('separates words joined by a dash or slash', () => {
    expect(tokenize('fast—very fast and/or slow')).toEqual(['fast', 'very', 'fast', 'and', 'or', 'slow']);
  });

  it('drops tokens that are only punctuation', () => {
    expect(tokenize('one - two ... "" three')).toEqual(['one', 'two', 'three']);
  });
});

describe('paragraph boundaries', () => {
  it('always agree with the words, for any text', () => {
    fc.assert(
      fc.property(fc.fullUnicodeString({ maxLength: 200 }), (input) => {
        const { words, paragraphs } = new TextProcessor().processText(input);
        const covered = paragraphs.reduce((total, p) => total + p.endWordIndex - p.startWordIndex + 1, 0);
        expect(covered).toBe(words.length);
      })
    );
  });
});

describe('splitAtAnchor', () => {
  it('does not cut an emoji in half', () => {
    expect(splitAtAnchor('🌍', 1)).toEqual(['', '🌍', '']);
  });

  it('gives back the same word when joined', () => {
    fc.assert(
      fc.property(fc.fullUnicodeString({ minLength: 1 }), fc.nat(50), (word, at) => {
        expect(splitAtAnchor(word, at).join('')).toBe(word);
      })
    );
  });
});

describe('stripMarkdown', () => {
  it('keeps the words and drops the markup', () => {
    const plain = stripMarkdown('# Title\n\nRead **this** [guide](https://example.com/a) with `code`.');
    expect(plain).toBe('Title\n\nRead this guide with code.');
  });
});
