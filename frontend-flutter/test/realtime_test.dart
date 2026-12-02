import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/storage/token_storage.dart';
import 'package:skillswap_mobile/models/conversation.dart';
import 'package:skillswap_mobile/models/message.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/read_event.dart';
import 'package:skillswap_mobile/models/user.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/providers/chat_provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/services/auth_service.dart';
import 'package:skillswap_mobile/services/conversation_service.dart';
import 'package:skillswap_mobile/services/message_service.dart';
import 'package:skillswap_mobile/services/realtime_service.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('ChatProvider handles realtime messages, read receipts, and reconnects', () async {
    final realtime = FakeRealtimeService();
    final conversations = ConversationsProvider(FakeConversationRepository(), realtime: realtime);
    final messages = FakeMessageRepository();
    final provider = ChatProvider(
      conversationId: 'conversation-1',
      currentUserId: 'me',
      service: messages,
      conversationsProvider: conversations,
      realtime: realtime,
    );
    final incoming = _message(id: 'message-1', conversationId: 'conversation-1', senderId: 'other');

    realtime.emitMessage(incoming);
    await _flush();
    expect(provider.messages, hasLength(1));
    realtime.emitMessage(incoming);
    realtime.emitMessage(_message(id: 'other-conversation', conversationId: 'conversation-2', senderId: 'other'));
    await _flush();
    expect(provider.messages, hasLength(1));

    provider.addIncoming(_message(id: 'mine', conversationId: 'conversation-1', senderId: 'me'));
    realtime.emitRead(ReadEvent(conversationId: 'conversation-1', readerId: 'other', readAt: DateTime(2026, 1, 2)));
    await _flush();
    expect(provider.messages.singleWhere((message) => message.id == 'mine').readAt, DateTime(2026, 1, 2));

    final callsBeforeReconnect = messages.listCalls;
    realtime.emitConnection(true);
    await _flush();
    expect(messages.listCalls, greaterThan(callsBeforeReconnect));

    provider.dispose();
    conversations.dispose();
    await realtime.close();
  });

  test('ConversationsProvider updates unread messages and ordering from realtime', () async {
    final realtime = FakeRealtimeService();
    final provider = ConversationsProvider(FakeConversationRepository(), realtime: realtime, currentUserId: 'me');
    final target = _conversation('conversation-1');
    final other = _conversation('conversation-2');
    provider.conversations.addAll([other, target]);

    realtime.emitMessage(_message(id: 'incoming', conversationId: target.id, senderId: 'other'));
    await _flush();
    expect(provider.conversations.first.id, target.id);
    expect(provider.conversations.first.unreadCount, 1);

    realtime.emitMessage(_message(id: 'mine', conversationId: target.id, senderId: 'me'));
    await _flush();
    expect(provider.conversations.first.unreadCount, 1);

    provider.dispose();
    await realtime.close();
  });

  test('the suspended stream can trigger AuthProvider.markSuspended', () async {
    final realtime = FakeRealtimeService();
    final storage = FakeTokenStorage();
    final apiClient = ApiClient(storage);
    final auth = AuthProvider(authService: AuthService(apiClient), tokenStorage: storage, apiClient: apiClient)
      ..status = AuthStatus.authenticated
      ..user = const User(id: 'me', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', role: 'student', status: 'active');
    final completed = Completer<void>();
    final subscription = realtime.suspended.listen((_) async {
      await auth.markSuspended();
      completed.complete();
    });

    realtime.emitSuspended();
    await completed.future;
    expect(auth.suspended, isTrue);
    expect(auth.status, AuthStatus.anonymous);
    expect(auth.user, isNull);

    await subscription.cancel();
    await realtime.close();
  });
}

Future<void> _flush() => Future<void>.delayed(Duration.zero);

Message _message({required String id, required String conversationId, required String senderId}) => Message(
      id: id,
      conversationId: conversationId,
      senderId: senderId,
      content: 'Bonjour',
      createdAt: DateTime(2026, 1, 1),
    );

Conversation _conversation(String id) => Conversation.fromJson({
      'id': id,
      'otherUser': {'id': 'other', 'firstName': 'Grace', 'lastName': 'Hopper'},
      'unreadCount': 0,
      'createdAt': '2026-01-01T00:00:00.000Z',
      'updatedAt': '2026-01-01T00:00:00.000Z',
    });

class FakeRealtimeService implements RealtimeService {
  final _messages = StreamController<Message>.broadcast();
  final _reads = StreamController<ReadEvent>.broadcast();
  final _connections = StreamController<bool>.broadcast();
  final _suspended = StreamController<void>.broadcast();
  bool _connected = false;

  @override
  Stream<Message> get messageNew => _messages.stream;
  @override
  Stream<ReadEvent> get messageRead => _reads.stream;
  @override
  Stream<bool> get connection => _connections.stream;
  @override
  Stream<void> get suspended => _suspended.stream;
  @override
  bool get isConnected => _connected;
  @override
  Future<void> connect() async {}
  @override
  void disconnect() => _connected = false;

  void emitMessage(Message message) => _messages.add(message);
  void emitRead(ReadEvent event) => _reads.add(event);
  void emitConnection(bool connected) {
    _connected = connected;
    _connections.add(connected);
  }
  void emitSuspended() => _suspended.add(null);
  Future<void> close() async {
    await _messages.close();
    await _reads.close();
    await _connections.close();
    await _suspended.close();
  }
}

class FakeConversationRepository implements ConversationRepository {
  @override
  Future<Conversation> create(String participantId) async => _conversation('new-conversation');
  @override
  Future<(List<Conversation>, Pagination)> list({int page = 1, int limit = 20}) async => (const <Conversation>[], const Pagination(page: 1, limit: 20, total: 0, pages: 1));
  @override
  Future<void> markRead(String id) async {}
}

class FakeMessageRepository implements MessageRepository {
  int listCalls = 0;
  @override
  Future<(List<Message>, bool)> list(String conversationId, {String? before, int limit = 30}) async {
    listCalls++;
    return (const <Message>[], false);
  }
  @override
  Future<Message> send(String conversationId, String content) async => _message(id: 'sent', conversationId: conversationId, senderId: 'me');
}

class FakeTokenStorage extends TokenStorage {
  FakeTokenStorage();
  @override
  Future<void> delete() async {}
}
