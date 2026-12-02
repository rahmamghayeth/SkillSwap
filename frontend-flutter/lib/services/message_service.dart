import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/message.dart';

abstract class MessageRepository {
  Future<(List<Message>, bool)> list(String conversationId, {String? before, int limit = 30});
  Future<Message> send(String conversationId, String content);
}

class MessageService implements MessageRepository {
  MessageService(this._apiClient);
  final ApiClient _apiClient;

  @override
  Future<(List<Message>, bool)> list(String conversationId, {String? before, int limit = 30}) async {
    final response = await _apiClient.get('/messages/$conversationId', query: {'before': before, 'limit': limit});
    final rawMessages = response?['messages'];
    if (rawMessages is List) return (rawMessages.whereType<Map>().map(Message.fromJson).toList(growable: false), response?['hasMore'] == true);
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }

  @override
  Future<Message> send(String conversationId, String content) async {
    final response = await _apiClient.post('/messages', data: {'conversationId': conversationId, 'content': content});
    final message = response?['message'];
    if (message is Map) return Message.fromJson(message);
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }
}
