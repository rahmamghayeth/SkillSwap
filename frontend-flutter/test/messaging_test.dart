import 'package:flutter_test/flutter_test.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/conversation.dart';
import 'package:skillswap_mobile/models/message.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/skill.dart';
import 'package:skillswap_mobile/providers/chat_provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/services/conversation_service.dart';
import 'package:skillswap_mobile/services/message_service.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('messaging models', () {
    test('parses Message and Conversation with and without lastMessage', () {
      final message = Message.fromJson({'id': 'm1', 'conversationId': 'c1', 'senderId': 'u1', 'content': 'Bonjour', 'createdAt': '2026-01-02T10:00:00.000Z', 'readAt': null});
      final conversation = Conversation.fromJson({'id': 'c1', 'otherUser': _userJson, 'lastMessage': {'content': 'Bonjour', 'senderId': 'u1', 'createdAt': '2026-01-02T10:00:00.000Z'}, 'unreadCount': 2, 'createdAt': '2026-01-01T10:00:00.000Z', 'updatedAt': '2026-01-02T10:00:00.000Z'});
      final empty = Conversation.fromJson({'id': 'c2', 'otherUser': _userJson, 'unreadCount': 0, 'createdAt': '2026-01-01T10:00:00.000Z', 'updatedAt': '2026-01-01T10:00:00.000Z'});
      expect(message.readAt, isNull);
      expect(conversation.lastMessage?.content, 'Bonjour');
      expect(empty.lastMessage, isNull);
    });
  });

  group('ChatProvider', () {
    late _FakeConversationRepository conversationsService;
    late ConversationsProvider conversations;

    setUp(() {
      conversationsService = _FakeConversationRepository();
      conversations = ConversationsProvider(conversationsService, currentUserId: 'me');
      conversations.conversations.add(_conversation());
    });

    tearDown(() => conversations.dispose());

    test('initial load marks incoming messages read', () async {
      final service = _FakeMessageRepository(responses: [([_message('m1', sender: 'other')], false)]);
      final provider = ChatProvider(conversationId: 'c1', currentUserId: 'me', service: service, conversationsProvider: conversations);
      await provider.load();
      expect(provider.messages, hasLength(1));
      expect(conversationsService.marked, ['c1']);
      provider.dispose();
    });

    test('loadOlder prepends without duplicates', () async {
      final service = _FakeMessageRepository(responses: [([_message('m2'), _message('m3')], true), ([_message('m1'), _message('m2')], false)]);
      final provider = ChatProvider(conversationId: 'c1', currentUserId: 'me', service: service, conversationsProvider: conversations);
      await provider.load();
      await provider.loadOlder();
      expect(provider.messages.map((message) => message.id), ['m1', 'm2', 'm3']);
      provider.dispose();
    });

    test('send appends and updates conversations', () async {
      final sent = _message('m4', sender: 'me');
      final service = _FakeMessageRepository(responses: const [], sent: sent);
      final provider = ChatProvider(conversationId: 'c1', currentUserId: 'me', service: service, conversationsProvider: conversations);
      expect(await provider.send('  Salut  '), isTrue);
      expect(provider.messages.single.id, 'm4');
      expect(conversations.conversations.single.lastMessage?.content, 'Salut');
      provider.dispose();
    });

    test('pollLatest merges read updates and addIncoming dedupes', () async {
      final unread = _message('m1', sender: 'other');
      final read = Message(id: 'm1', conversationId: 'c1', senderId: 'other', content: 'Bonjour', createdAt: unread.createdAt, readAt: DateTime(2026, 1, 1, 10, 1));
      final service = _FakeMessageRepository(responses: [([unread], false), ([read], false)]);
      final provider = ChatProvider(conversationId: 'c1', currentUserId: 'me', service: service, conversationsProvider: conversations);
      await provider.load();
      await provider.pollLatest();
      provider.addIncoming(read);
      expect(provider.messages, hasLength(1));
      expect(provider.messages.single.readAt, isNotNull);
      provider.dispose();
    });

    test('maps rate limiting to French feedback', () async {
      final service = _FakeMessageRepository(responses: const [], sendError: const ApiException(status: 429, code: 'RATE_LIMITED', message: 'Too many requests'));
      final provider = ChatProvider(conversationId: 'c1', currentUserId: 'me', service: service, conversationsProvider: conversations);
      expect(await provider.send('Bonjour'), isFalse);
      expect(provider.error, 'Vous envoyez trop de messages. Patientez un instant.');
      provider.dispose();
    });
  });

  group('ConversationsProvider', () {
    test('calculates unread total, marks read, and updates incoming messages', () async {
      final service = _FakeConversationRepository();
      final provider = ConversationsProvider(service, currentUserId: 'me');
      provider.conversations.addAll([_conversation(id: 'older', unread: 2, updatedAt: DateTime(2026, 1, 1)), _conversation(id: 'c1', unread: 1, updatedAt: DateTime(2026, 1, 2))]);
      expect(provider.unreadTotal, 3);
      await provider.markRead('c1');
      expect(provider.unreadTotal, 2);
      provider.applyIncoming(_message('m5', sender: 'other', conversationId: 'older', createdAt: DateTime(2026, 1, 3)));
      expect(provider.conversations.first.id, 'older');
      expect(provider.conversations.first.unreadCount, 3);
      provider.applyIncoming(_message('m6', sender: 'me', conversationId: 'older', createdAt: DateTime(2026, 1, 4)));
      expect(provider.conversations.first.unreadCount, 3);
      provider.dispose();
    });
  });
}

const _userJson = {'id': 'other', 'firstName': 'Ada', 'lastName': 'Lovelace', 'city': 'Tunis'};

Conversation _conversation({String id = 'c1', int unread = 0, DateTime? updatedAt}) => Conversation(
      id: id,
      otherUser: const SkillOwner(id: 'other', firstName: 'Ada', lastName: 'Lovelace', city: 'Tunis'),
      unreadCount: unread,
      createdAt: DateTime(2026, 1, 1),
      updatedAt: updatedAt ?? DateTime(2026, 1, 2),
    );

Message _message(String id, {String sender = 'me', String conversationId = 'c1', DateTime? createdAt}) => Message(id: id, conversationId: conversationId, senderId: sender, content: sender == 'me' ? 'Salut' : 'Bonjour', createdAt: createdAt ?? DateTime(2026, 1, 1, int.tryParse(id.replaceAll(RegExp(r'\D'), '')) ?? 1));

class _FakeConversationRepository implements ConversationRepository {
  final List<String> marked = [];
  @override
  Future<Conversation> create(String participantId) async => _conversation();
  @override
  Future<(List<Conversation>, Pagination)> list({int page = 1, int limit = 20}) async => (<Conversation>[], const Pagination(page: 1, limit: 20, total: 0, pages: 1));
  @override
  Future<void> markRead(String id) async => marked.add(id);
}

class _FakeMessageRepository implements MessageRepository {
  _FakeMessageRepository({required this.responses, this.sent, this.sendError});
  final List<(List<Message>, bool)> responses;
  final Message? sent;
  final ApiException? sendError;
  int _listIndex = 0;
  @override
  Future<(List<Message>, bool)> list(String conversationId, {String? before, int limit = 30}) async {
    final response = responses[_listIndex < responses.length ? _listIndex++ : responses.length - 1];
    return response;
  }
  @override
  Future<Message> send(String conversationId, String content) async {
    if (sendError != null) throw sendError!;
    final message = sent;
    if (message == null) throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Invalid');
    return Message(id: message.id, conversationId: message.conversationId, senderId: message.senderId, content: content, createdAt: message.createdAt, readAt: message.readAt);
  }
}
