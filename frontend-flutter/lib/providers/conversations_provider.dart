import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/conversation.dart';
import 'package:skillswap_mobile/models/message.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/services/conversation_service.dart';
import 'package:skillswap_mobile/services/realtime_service.dart';

class ConversationsProvider extends ChangeNotifier with WidgetsBindingObserver {
  ConversationsProvider(this._service, {RealtimeService? realtime, String? currentUserId})
      : _realtime = realtime,
        _currentUserId = currentUserId {
    WidgetsBinding.instance.addObserver(this);
    _messageSubscription = _realtime?.messageNew.listen(applyIncoming);
    _connectionSubscription = _realtime?.connection.listen(_handleConnection);
  }

  final ConversationRepository _service;
  final RealtimeService? _realtime;
  final List<Conversation> conversations = [];
  Pagination? pagination;
  bool loading = false;
  String? error;
  String? _currentUserId;
  bool _active = false;
  bool _resumed = true;
  Timer? _timer;
  int _requestCounter = 0;
  bool _connected = false;
  StreamSubscription<Message>? _messageSubscription;
  StreamSubscription<bool>? _connectionSubscription;

  int get unreadTotal => conversations.fold(0, (total, conversation) => total + conversation.unreadCount);

  void updateAuth(AuthProvider auth) {
    final shouldBeActive = auth.status == AuthStatus.authenticated && !(auth.user?.isAdmin ?? true);
    final nextUserId = shouldBeActive ? auth.user?.id : null;
    if (!shouldBeActive) {
      _clear();
      return;
    }
    if (!_active || _currentUserId != nextUserId) {
      _active = true;
      _currentUserId = nextUserId;
      conversations.clear();
      pagination = null;
      error = null;
      _startPolling();
      unawaited(refresh());
    }
  }

  Future<void> refresh() async {
    if (!_active) return;
    final request = ++_requestCounter;
    loading = true;
    error = null;
    notifyListeners();
    try {
      final result = await _service.list(page: 1, limit: 50);
      if (request != _requestCounter || !_active) return;
      conversations..clear()..addAll(result.$1);
      pagination = result.$2;
    } on ApiException catch (exception) {
      if (request == _requestCounter && _active) error = _message(exception);
    } finally {
      if (request == _requestCounter && _active) {
        loading = false;
        notifyListeners();
      }
    }
  }

  Future<void> markRead(String id) async {
    await _service.markRead(id);
    final index = conversations.indexWhere((conversation) => conversation.id == id);
    if (index >= 0) {
      conversations[index] = conversations[index].copyWith(unreadCount: 0);
      notifyListeners();
    }
  }

  Future<Conversation> startConversation(String participantId) async {
    final conversation = await _service.create(participantId);
    _upsert(conversation);
    notifyListeners();
    return conversation;
  }

  void applyIncoming(Message message) {
    final index = conversations.indexWhere((conversation) => conversation.id == message.conversationId);
    if (index < 0) {
      unawaited(refresh());
      return;
    }
    final current = conversations.removeAt(index);
    final isMine = message.senderId == _currentUserId;
    conversations.insert(0, current.copyWith(
      lastMessage: LastMessage(content: message.content, senderId: message.senderId, createdAt: message.createdAt),
      updatedAt: message.createdAt,
      unreadCount: isMine ? current.unreadCount : current.unreadCount + 1,
    ));
    notifyListeners();
  }

  void _upsert(Conversation conversation) {
    conversations.removeWhere((item) => item.id == conversation.id);
    conversations.add(conversation);
    conversations.sort((first, second) => second.updatedAt.compareTo(first.updatedAt));
  }

  void _startPolling() {
    _timer?.cancel();
    if (!_active || !_resumed) return;
    _timer = Timer.periodic(Duration(seconds: _connected ? 120 : 30), (_) => unawaited(refresh()));
  }

  void _handleConnection(bool connected) {
    _connected = connected;
    _startPolling();
    if (connected && _active) unawaited(refresh());
  }

  void _clear() {
    _active = false;
    _currentUserId = null;
    _timer?.cancel();
    _timer = null;
    _requestCounter++;
    conversations.clear();
    pagination = null;
    loading = false;
    error = null;
    notifyListeners();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _resumed = state == AppLifecycleState.resumed;
    if (_resumed) {
      _startPolling();
      unawaited(refresh());
    } else {
      _timer?.cancel();
      _timer = null;
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    unawaited(_messageSubscription?.cancel() ?? Future<void>.value());
    unawaited(_connectionSubscription?.cancel() ?? Future<void>.value());
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  static String _message(ApiException exception) => switch (exception.code) {
        'NETWORK_ERROR' => 'Impossible de joindre le serveur.',
        'FORBIDDEN' => 'Action non autorisée.',
        _ => 'Impossible de charger les messages.',
      };
}
