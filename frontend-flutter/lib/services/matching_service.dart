import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/match.dart';
import 'package:skillswap_mobile/models/pagination.dart';

abstract class MatchingRepository {
  Future<(List<MatchResult>, Pagination)> list({
    bool mutualOnly = false,
    int page = 1,
    int limit = 20,
  });
}

class MatchingService implements MatchingRepository {
  MatchingService(this._apiClient);

  final ApiClient _apiClient;

  @override
  Future<(List<MatchResult>, Pagination)> list({
    bool mutualOnly = false,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await _apiClient.get(
      '/matching',
      query: {'mutualOnly': mutualOnly, 'page': page, 'limit': limit},
    );
    final matches = response?['matches'];
    final pagination = response?['pagination'];
    if (matches is List && pagination is Map) {
      return (
        matches.whereType<Map>().map(MatchResult.fromJson).toList(growable: false),
        Pagination.fromJson(pagination),
      );
    }
    throw const ApiException(
      status: 0,
      code: 'INVALID_RESPONSE',
      message: 'Réponse du serveur invalide.',
    );
  }
}
