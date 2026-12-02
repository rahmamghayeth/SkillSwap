import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/conversation.dart';
import 'package:skillswap_mobile/models/pagination.dart';

abstract class ConversationRepository {
  Future<(List<Conversation>, Pagination)> list({int page = 1, int limit = 20});
  Future<Conversation> create(String participantId);
  Future<void> markRead(String id);
}

class ConversationService implements ConversationRepository {
  ConversationService(this._apiClient);
  final ApiClient _apiClient;

  @override
  Future<(List<Conversation>, Pagination)> list({int page = 1, int limit = 20}) async {
    final response = await _apiClient.get('/conversations', query: {'page': page, 'limit': limit});
    final rawConversations = response?['conversations'];
    final rawPagination = response?['pagination'];
    if (rawConversations is List && rawPagination is Map) {
      return (rawConversations.whereType<Map>().map(Conversation.fromJson).toList(growable: false), Pagination.fromJson(rawPagination));
    }
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }

  @override
  Future<Conversation> create(String participantId) async {
    final response = await _apiClient.post('/conversations', data: {'participantId': participantId});
    final conversation = response?['conversation'];
    if (conversation is Map) return Conversation.fromJson(conversation);
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }

  @override
  Future<void> markRead(String id) => _apiClient.put('/conversations/$id/read');
}
