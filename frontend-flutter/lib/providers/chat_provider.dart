import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/message.dart';
import 'package:skillswap_mobile/models/read_event.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/services/message_service.dart';
import 'package:skillswap_mobile/services/realtime_service.dart';

class ChatProvider extends ChangeNotifier with WidgetsBindingObserver {
  ChatProvider({
    required this.conversationId,
    required this.currentUserId,
    required MessageRepository service,
    required ConversationsProvider conversationsProvider,
    RealtimeService? realtime,
  })  : _service = service,
        _conversationsProvider = conversationsProvider,
        _realtime = realtime,
        _connected = realtime?.isConnected ?? false {
    WidgetsBinding.instance.addObserver(this);
    _messageSubscription = _realtime?.messageNew.listen(addIncoming);
    _readSubscription = _realtime?.messageRead.listen(_applyRead);
    _connectionSubscription = _realtime?.connection.listen(_handleConnection);
    _startPolling();
  }

  final String conversationId;
  final String currentUserId;
  final MessageRepository _service;
  final ConversationsProvider _conversationsProvider;
  final RealtimeService? _realtime;
  final List<Message> messages = [];
  bool hasMore = false;
  bool loading = false;
  bool loadingOlder = false;
  bool sending = false;
  String? error;
  Timer? _timer;
  bool _resumed = true;
  bool _connected;
  int _requestCounter = 0;
  StreamSubscription<Message>? _messageSubscription;
  StreamSubscription<ReadEvent>? _readSubscription;
  StreamSubscription<bool>? _connectionSubscription;

  bool get isConnected => _connected;

  Future<void> load() async {
    final request = ++_requestCounter;
    loading = true;
    error = null;
    notifyListeners();
    try {
      final result = await _service.list(conversationId, limit: 30);
      if (request != _requestCounter) return;
      messages..clear()..addAll(_merge(const [], result.$1));
      hasMore = result.$2;
      await _markIncomingRead(result.$1);
    } on ApiException catch (exception) {
      if (request == _requestCounter) error = _message(exception);
    } finally {
      if (request == _requestCounter) {
        loading = false;
        notifyListeners();
      }
    }
  }

  Future<void> loadOlder() async {
    if (loadingOlder || !hasMore || messages.isEmpty) return;
    final before = messages.first.id;
    final request = ++_requestCounter;
    loadingOlder = true;
    notifyListeners();
    try {
      final result = await _service.list(conversationId, before: before, limit: 30);
      if (request != _requestCounter) return;
      final merged = _merge(messages, result.$1);
      messages
        ..clear()
        ..addAll(merged);
      hasMore = result.$2;
    } on ApiException catch (exception) {
      if (request == _requestCounter) error = _message(exception);
    } finally {
      if (request == _requestCounter) {
        loadingOlder = false;
        notifyListeners();
      }
    }
  }

  Future<bool> send(String content) async {
    final trimmed = content.trim();
    if (trimmed.isEmpty) {
      error = 'Message invalide (1 à 2000 caractères).';
      notifyListeners();
      return false;
    }
    sending = true;
    error = null;
    notifyListeners();
    try {
      final message = await _service.send(conversationId, trimmed);
      _replaceMessages([message]);
      _conversationsProvider.applyIncoming(message);
      return true;
    } on ApiException catch (exception) {
      error = _message(exception);
      return false;
    } finally {
      sending = false;
      notifyListeners();
    }
  }

  Future<void> pollLatest() async {
    final request = _requestCounter;
    try {
      final result = await _service.list(conversationId, limit: 30);
      if (request != _requestCounter) return;
      final existingIds = messages.map((message) => message.id).toSet();
      final newIncoming = result.$1.where((message) => !existingIds.contains(message.id) && message.senderId != currentUserId).toList(growable: false);
      _replaceMessages(result.$1);
      for (final message in newIncoming) {
        _conversationsProvider.applyIncoming(message);
      }
      if (newIncoming.isNotEmpty) await _markIncomingRead(newIncoming);
    } on ApiException catch (exception) {
      if (request == _requestCounter) {
        error = _message(exception);
        notifyListeners();
      }
    }
  }

  void addIncoming(Message message) {
    if (message.conversationId != conversationId) return;
    final isNew = !messages.any((item) => item.id == message.id);
    _replaceMessages([message]);
    _conversationsProvider.applyIncoming(message);
    if (isNew && message.senderId != currentUserId) unawaited(_markIncomingRead([message]));
  }

  void _applyRead(ReadEvent event) {
    if (event.conversationId != conversationId || event.readerId == currentUserId) return;
    final updated = messages
        .map((message) => message.senderId == currentUserId ? message.copyWith(readAt: event.readAt) : message)
        .toList(growable: false);
    messages
      ..clear()
      ..addAll(updated);
    notifyListeners();
  }

  void _handleConnection(bool connected) {
    _connected = connected;
    _startPolling();
    if (connected) unawaited(pollLatest());
    notifyListeners();
  }

  Future<void> _markIncomingRead(List<Message> items) async {
    if (!items.any((message) => message.senderId != currentUserId)) return;
    try {
      await _conversationsProvider.markRead(conversationId);
      final now = DateTime.now();
      final updated = messages.map((message) => message.senderId == currentUserId ? message : message.copyWith(readAt: message.readAt ?? now)).toList(growable: false);
      messages
        ..clear()
        ..addAll(updated);
    } on ApiException catch (exception) {
      error = _message(exception);
    }
  }

  void _replaceMessages(List<Message> incoming) {
    final merged = _merge(messages, incoming);
    messages
      ..clear()
      ..addAll(merged);
  }

  List<Message> _merge(List<Message> current, List<Message> incoming) {
    final byId = <String, Message>{for (final message in current) message.id: message};
    for (final message in incoming) {
      byId[message.id] = message;
    }
    final merged = byId.values.toList()..sort((first, second) => first.createdAt.compareTo(second.createdAt));
    return merged;
  }

  void _startPolling() {
    _timer?.cancel();
    if (!_resumed) return;
    _timer = Timer.periodic(Duration(seconds: _connected ? 60 : 5), (_) => unawaited(pollLatest()));
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _resumed = state == AppLifecycleState.resumed;
    if (_resumed) {
      _startPolling();
      unawaited(pollLatest());
    } else {
      _timer?.cancel();
      _timer = null;
    }
  }

  @override
  void dispose() {
    _requestCounter++;
    _timer?.cancel();
    unawaited(_messageSubscription?.cancel() ?? Future<void>.value());
    unawaited(_readSubscription?.cancel() ?? Future<void>.value());
    unawaited(_connectionSubscription?.cancel() ?? Future<void>.value());
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  static String _message(ApiException exception) => switch (exception.code) {
        'NOT_FOUND' => 'Conversation introuvable ou indisponible.',
        'RATE_LIMITED' => 'Vous envoyez trop de messages. Patientez un instant.',
        'NETWORK_ERROR' => 'Impossible de joindre le serveur.',
        'VALIDATION_ERROR' => 'Message invalide (1 à 2000 caractères).',
        _ => 'Une erreur est survenue. Réessayez.',
      };
}
