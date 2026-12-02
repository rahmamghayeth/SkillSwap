import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/skill.dart';

class SkillService {
  SkillService(this._apiClient);

  final ApiClient _apiClient;

  Future<(List<Skill>, Pagination)> list({
    String? q,
    String? category,
    String? type,
    String? level,
    String? userId,
    bool? mine,
    int? page,
    int? limit,
  }) async {
    final response = await _apiClient.get(
      '/skills',
      query: {
        if (q != null && q.isNotEmpty) 'q': q,
        if (category != null && category.isNotEmpty) 'category': category,
        if (type != null && type.isNotEmpty) 'type': type,
        if (level != null && level.isNotEmpty) 'level': level,
        if (userId != null && userId.isNotEmpty) 'userId': userId,
        if (mine != null) 'mine': mine,
        if (page != null) 'page': page,
        if (limit != null) 'limit': limit,
      },
    );
    final rawSkills = response?['skills'];
    final rawPagination = response?['pagination'];
    if (rawSkills is List && rawPagination is Map) {
      return (
        rawSkills
            .whereType<Map>()
            .map(Skill.fromJson)
            .toList(growable: false),
        Pagination.fromJson(rawPagination),
      );
    }
    throw const ApiException(
      status: 0,
      code: 'INVALID_RESPONSE',
      message: 'Réponse du serveur invalide.',
    );
  }

  Future<Skill> get(String id) async => _skill(await _apiClient.get('/skills/$id'));

  Future<Skill> create(Map<String, dynamic> payload) async =>
      _skill(await _apiClient.post('/skills', data: payload));

  Future<Skill> update(String id, Map<String, dynamic> payload) async =>
      _skill(await _apiClient.put('/skills/$id', data: payload));

  Future<void> delete(String id) => _apiClient.delete('/skills/$id');

  Skill _skill(Map<String, dynamic>? response) {
    final skill = response?['skill'];
    if (skill is Map) {
      return Skill.fromJson(skill);
    }
    throw const ApiException(
      status: 0,
      code: 'INVALID_RESPONSE',
      message: 'Réponse du serveur invalide.',
    );
  }
}
