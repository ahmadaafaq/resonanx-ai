/**
 * Simple transliteration mapping for Hindi (Devanagari) to Latin (Hinglish).
 * This is designed to help English-centric TTS models speak Hindi more naturally.
 */

const mapping: Record<string, string> = {
    // Vowels
    'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
    'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
    'अं': 'an', 'अः': 'ah',

    // Consonants
    'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
    'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
    'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
    'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm',
    'य': 'y', 'र': 'r', 'l': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
    'क्ष': 'ksh', 'त्र': 'tra', 'ज्ञ': 'gya',

    // Matras (Vowel signs)
    'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
    'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ः': 'ah',
    'ँ': 'n', '़': '', // Nukta
    '्': '', // Halant (removes implicit 'a', handled in logic)
};

const implicitA = 'a';

/**
 * Transliterates Devanagari text to Latin phonetics.
 * This is a basic implementation and can be refined further.
 */
export function transliterateHindi(text: string): string {
    let result = '';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const nextChar = text[i + 1];

        // Check for explicit mapping
        if (mapping[char] !== undefined) {
            result += mapping[char];

            // Handle implicit 'a' for consonants if not followed by a matra or halant
            const isConsonant = 'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह'.includes(char);
            const isNextMatra = nextChar && Object.keys(mapping).some(k => k.length === 1 && 'ािीुूृेैोौूंः्'.includes(k) && k === nextChar);

            if (isConsonant && !isNextMatra && nextChar !== ' ') {
                // Basic logic: add 'a' if it's a consonant and NO matra follows
                // This is a simplification.
                result += implicitA;
            }
        } else {
            result += char;
        }
    }

    // Clean up double vowels and some common phonetic issues
    return result
        .replace(/aaa/g, 'aa')
        .replace(/ii/g, 'ee')
        .replace(/uu/g, 'oo')
        .replace(/\s+/g, ' ');
}

/**
 * Checks if a string contains Devanagari characters.
 */
export function hasHindi(text: string): boolean {
    return /[\u0900-\u097F]/.test(text);
}
