String? validateEmail(String? value) {
  final email = value?.trim() ?? '';
  final isValid = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email);
  if (email.length > 254 || !isValid) {
    return 'Entrez une adresse e-mail valide.';
  }
  return null;
}

String? validatePassword(String? value) {
  final length = value?.length ?? 0;
  if (length < 8 || length > 72) {
    return 'Le mot de passe doit contenir entre 8 et 72 caractères.';
  }
  return null;
}

String? validateRequiredName(String? value) {
  final name = value?.trim() ?? '';
  if (name.isEmpty) {
    return 'Ce champ est obligatoire.';
  }
  if (name.length > 60) {
    return 'Ce champ ne peut pas dépasser 60 caractères.';
  }
  return null;
}

String? validatePasswordConfirmation(String? value, String password) {
  if (value != password) {
    return 'Les mots de passe ne correspondent pas.';
  }
  return null;
}

String? validateUniversity(String? value) => _validateOptional(value, 120);

String? validateCity(String? value) => _validateOptional(value, 80);

String? validateSkillName(String? value) => _validateRequired(value, 100);

String? validateSkillTitle(String? value) => _validateRequired(value, 120);

String? validateSkillDescription(String? value) => _validateOptional(value, 1000);

String? validateExchangeInReturn(String? value) => _validateOptional(value, 300);

String? validateSkillCategory(String? value) {
  const categories = {
    'technology', 'music', 'languages', 'art_design', 'sports', 'cooking',
    'sciences', 'literature', 'other',
  };
  if (!categories.contains(value)) {
    return 'Choisissez une catégorie.';
  }
  return null;
}

String? validateSkillType(String? value) {
  if (value != 'offered' && value != 'wanted') {
    return 'Choisissez le type d’annonce.';
  }
  return null;
}

String? validateProfilePictureUrl(String? value) {
  final url = value?.trim() ?? '';
  if (url.isEmpty) {
    return null;
  }
  final uri = Uri.tryParse(url);
  if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) {
    return 'Utilisez une adresse HTTPS valide.';
  }
  if (url.length > 500) {
    return 'Ce champ ne peut pas dépasser 500 caractères.';
  }
  return null;
}

String? _validateRequired(String? value, int maximum) {
  final text = value?.trim() ?? '';
  if (text.isEmpty) {
    return 'Ce champ est obligatoire.';
  }
  if (text.length > maximum) {
    return 'Ce champ ne peut pas dépasser $maximum caractères.';
  }
  return null;
}

String? _validateOptional(String? value, int maximum) {
  if ((value?.trim().length ?? 0) > maximum) {
    return 'Ce champ ne peut pas dépasser $maximum caractères.';
  }
  return null;
}
