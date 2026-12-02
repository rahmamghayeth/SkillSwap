import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/exchange.dart';
import 'package:skillswap_mobile/models/pagination.dart';

abstract class ExchangeRepository {
  Future<(List<Exchange>, Pagination)> list({String? status, String? direction, int page = 1, int limit = 20});
  Future<Exchange> create({required String targetSkillId, required String offeredSkillId, String? message});
  Future<Exchange> respond(String id, String status);
  Future<Exchange> complete(String id);
}

class ExchangeService implements ExchangeRepository {
  ExchangeService(this._apiClient);
  final ApiClient _apiClient;

  @override
  Future<(List<Exchange>, Pagination)> list({String? status, String? direction, int page = 1, int limit = 20}) async {
    final response = await _apiClient.get('/exchanges', query: {
      if (status != null) 'status': status,
      if (direction != null) 'direction': direction,
      'page': page,
      'limit': limit,
    });
    final exchanges = response?['exchanges'];
    final pagination = response?['pagination'];
    if (exchanges is List && pagination is Map) {
      return (exchanges.whereType<Map>().map(Exchange.fromJson).toList(growable: false), Pagination.fromJson(pagination));
    }
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }

  @override
  Future<Exchange> create({required String targetSkillId, required String offeredSkillId, String? message}) =>
      _exchange(_apiClient.post('/exchanges', data: {
        'targetSkillId': targetSkillId,
        'offeredSkillId': offeredSkillId,
        if (message != null && message.trim().isNotEmpty) 'message': message.trim(),
      }));

  @override
  Future<Exchange> respond(String id, String status) => _exchange(_apiClient.put('/exchanges/$id', data: {'status': status}));

  @override
  Future<Exchange> complete(String id) => _exchange(_apiClient.put('/exchanges/$id/complete'));

  Future<Exchange> _exchange(Future<Map<String, dynamic>?> response) async {
    final data = await response;
    final exchange = data?['exchange'];
    if (exchange is Map) return Exchange.fromJson(exchange);
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }
}
