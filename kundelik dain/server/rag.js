import fs from 'node:fs';
import path from 'node:path';

/**
 * Very simple chunker that splits by double newlines (paragraphs)
 * or by "## " (sections).
 */
export function chunkDocument(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  // Split by markdown headers, handling potential \r\n
  const sections = content.split(/\r?\n## /).map((s, i) => i === 0 ? s : '## ' + s);
  
  const chunks = [];
  for (const section of sections) {
    if (section.trim().length > 0) {
      chunks.push(section.trim());
    }
  }
  return chunks;
}

/**
 * A basic keyword-based "retriever" with simple Kazakh stemming support.
 */
export function retrieve(query, chunks) {
  // Basic Kazakh suffixes to remove for better matching (crude stemming)
  const kkSuffixes = ['ны', 'ні', 'ды', 'ді', 'ты', 'ті', 'ның', 'нің', 'дың', 'дің', 'тың', 'тің', 'ға', 'ге', 'қа', 'ке', 'да', 'де', 'та', 'те', 'дан', 'ден', 'тан', 'тен', 'мен', 'бен', 'пен', 'лар', 'лер', 'дар', 'дер', 'тар', 'тер', 'ын', 'ін', 'ым', 'ім', 'ы', 'і', 'ыңыз', 'іңіз'];
  const ruSuffixes = ['ий', 'ие', 'ия', 'ию', 'ии', 'ой', 'ая', 'ое', 'ые', 'ов', 'ей', 'ям', 'ам', 'ами', 'ями', 'ах', 'ях', 'ти', 'ть', 'ет', 'ит', 'ут', 'ют', 'ешь', 'ишь', 'а', 'я', 'е', 'и', 'ы'];

  // Stop words to ignore
  const stopWords = new Set(['бала', 'және', 'үшін', 'мен', 'бен', 'пен', 'для', 'или', 'как', 'что', 'это', 'этот', 'был', 'была', 'было']);

  const processWord = (w) => {
    let word = w;
    if (stopWords.has(word)) return "";
    // Try Kazakh suffixes
    for (const s of kkSuffixes) {
      if (word.length > 3 + s.length && word.endsWith(s)) {
        word = word.slice(0, -s.length);
        break;
      }
    }
    // Try Russian suffixes
    for (const s of ruSuffixes) {
      if (word.length > 3 + s.length && word.endsWith(s)) {
        word = word.slice(0, -s.length);
        break;
      }
    }
    return word;
  };

  // Remove punctuation and lowercase
  const queryClean = query.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, " ");
  const rawWords = queryClean.split(/\s+/).filter(w => w.length >= 2);
  
  // English stop words
  const enStopWords = new Set(['what', 'kind', 'of', 'exercises', 'have', 'related', 'with', 'please', 'give', 'me', 'details', 'how', 'show', 'list', 'all', 'the', 'and', 'for', 'about']);
  
  // Translation map for common terms to improve English queries
  const translations = {
    'neck': ['мойын', 'шея', 'желке', 'затылок'],
    'back': ['арқа', 'спина', 'омыртқа', 'позвоночник'],
    'head': ['бас', 'голова', 'череп'],
    'leg': ['аяқ', 'нога', 'табан', 'стопа', 'тізе', 'колено'],
    'arm': ['қол', 'рука', 'алақан', 'ладонь', 'иық', 'плечо'],
    'belly': ['іш', 'живот', 'диафрагма'],
    'stomach': ['іш', 'живот'],
    'pelvis': ['жамбас', 'таз'],
    'sleep': ['ұйқы', 'сон'],
    'pain': ['ауру', 'боль', 'кернеу', 'напряжение'],
    'relax': ['босаңсыту', 'расслабление', 'тыныштандыру'],
    'baby': ['бала', 'ребенок', 'сәби'],
    'child': ['бала', 'ребенок'],
    'massage': ['массаж', 'сипау', 'уқалау', 'поглаживание'],
    'exercise': ['жаттығу', 'упражнение']
  };

  const augmentedWords = [];
  rawWords.forEach(w => {
    if (!enStopWords.has(w)) {
      augmentedWords.push(w);
      if (translations[w]) {
        augmentedWords.push(...translations[w]);
      }
    }
  });

  const stemmedWords = augmentedWords.map(processWord).filter(w => w.length > 0);
  
  const scored = chunks.map(chunk => {
    const chunkLower = chunk.toLowerCase();
    let score = 0;
    
    // Check for exact word matches or stemmed matches
    for (let i = 0; i < stemmedWords.length; i++) {
      const word = stemmedWords[i];
      
      if (chunkLower.includes(word)) {
        score += word.length;
        // Bonus for match in the first few words (title)
        const firstLine = chunkLower.split('\n')[0];
        if (firstLine.includes(word)) {
          score += 40; // Increased bonus
        }
      }
    }
    
    return { chunk, score };
  });

  const results = scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5) // Reduced from 10 to 5 for faster processing
    .map(s => s.chunk);

  return results;
}
