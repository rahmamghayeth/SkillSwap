import 'dart:async';

import 'package:skillswap_mobile/core/config/app_config.dart';
import 'package:skillswap_mobile/core/storage/token_storage.dart';
import 'package:skillswap_mobile/models/message.dart';
import 'package:skillswap_mobile/models/read_event.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

abstract class RealtimeService {
  Stream<Message> get messageNew;
  Stream<ReadEvent> get messageRead;
  Stream<bool> get connection;
  Stream<void> get suspended;
  bool get isConnected;
  Future<void> connect();
  void disconnect();
}

class SocketRealtimeService implements RealtimeService {
  SocketRealtimeService({required TokenStorage tokenStorage}) : _tokenStorage = tokenStorage;

  final TokenStorage _tokenStorage;
  final _messageNewController = StreamController<Message>.broadcast();
  final _messageReadController = StreamController<ReadEvent>.broadcast();
  final _connectionController = StreamController<bool>.broadcast();
  final _suspendedController = StreamController<void>.broadcast();
  io.Socket? _socket;
  bool _connected = false;

  @override
  Stream<Message> get messageNew => _messageNewController.stream;

  @override
  Stream<ReadEvent> get messageRead => _messageReadController.stream;

  @override
  Stream<bool> get connection => _connectionController.stream;

  @override
  Stream<void> get suspended => _suspendedController.stream;

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect() async {
    if (_socket?.connected == true) return;
    final token = await _tokenStorage.read();
    if (token == null || token.isEmpty) {
      _setConnection(false);
      return;
    }

    disconnect();
    final socket = io.io(
      AppConfig.socketUrl,
      io.OptionBuilder()
          .setTransports(['websocket'])
          .setAuth({'token': token})
          .disableAutoConnect()
          .enableReconnection()
          .build(),
    );
    _socket = socket;
    socket.onConnect((_) => _setConnection(true));
    socket.onDisconnect((_) => _setConnection(false));
    socket.onConnectError((data) {
      _setConnection(false);
      if (_errorCode(data) == 'ACCOUNT_SUSPENDED') _suspendedController.add(null);
    });
    socket.on('message:new', _onMessageNew);
    socket.on('message:read', _onMessageRead);
    socket.on('account:suspended', (_) => _suspendedController.add(null));
    socket.connect();
  }

  @override
  void disconnect() {
    final socket = _socket;
    _socket = null;
    if (socket != null) {
      socket.dispose();
    }
    _setConnection(false);
  }

  void _onMessageNew(dynamic data) {
    if (data is! Map || data['message'] is! Map) return;
    _messageNewController.add(Message.fromJson(Map<dynamic, dynamic>.from(data['message'] as Map)));
  }

  void _onMessageRead(dynamic data) {
    if (data is! Map) return;
    _messageReadController.add(ReadEvent.fromJson(Map<dynamic, dynamic>.from(data)));
  }

  void _setConnection(bool connected) {
    _connected = connected;
    _connectionController.add(connected);
  }

  static String? _errorCode(dynamic data) => data is Map ? data['code']?.toString() : null;
}
