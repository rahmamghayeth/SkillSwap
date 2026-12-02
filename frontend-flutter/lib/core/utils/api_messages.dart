import 'package:skillswap_mobile/core/network/api_exception.dart';

String skillApiMessage(ApiException error) {
  switch (error.code) {
    case 'NETWORK_ERROR':
      return 'Impossible de joindre le serveur.';
    case 'NOT_FOUND':
      return 'Annonce introuvable.';
    case 'DUPLICATE_SKILL':
      return 'Vous avez déjà une annonce avec cette compétence et ce type.';
    default:
      return 'Une erreur est survenue. Réessayez.';
  }
}
