String normalizeKey(String value) {
  const accents = {
    'à': 'a', 'á': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a', 'å': 'a',
    'ç': 'c', 'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e', 'ì': 'i',
    'í': 'i', 'î': 'i', 'ï': 'i', 'ñ': 'n', 'ò': 'o', 'ó': 'o',
    'ô': 'o', 'ö': 'o', 'õ': 'o', 'ù': 'u', 'ú': 'u', 'û': 'u',
    'ü': 'u', 'ý': 'y', 'ÿ': 'y', 'œ': 'oe', 'æ': 'ae',
  };
  return value.toLowerCase().splitMapJoin(RegExp(r'[^\s]+'),
      onMatch: (match) => match[0]!.split('').map((char) => accents[char] ?? char).join(),
      onNonMatch: (_) => ' ').trim().replaceAll(RegExp(r'\s+'), ' ');
}
