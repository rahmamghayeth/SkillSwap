import 'package:flutter/foundation.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/exchange.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/services/exchange_service.dart';

class ExchangeActionException implements Exception {
  const ExchangeActionException(this.message);
  final String message;
  @override
  String toString() => message;
}

class ExchangesProvider extends ChangeNotifier {
  ExchangesProvider(this._service);
  final ExchangeRepository _service;
  final List<Exchange> exchanges = [];
  String direction = 'received';
  String? statusFilter;
  Pagination? pagination;
  bool loading = false;
  bool loadingMore = false;
  String? error;
  int _requestCounter = 0;

  Future<void> load() => _load(page: 1);
  Future<void> refresh() => load();

  Future<void> setDirection(String value) async {
    if (direction == value) return;
    direction = value;
    await load();
  }

  Future<void> setStatus(String? value) async {
    if (statusFilter == value) return;
    statusFilter = value;
    await load();
  }

  Future<void> loadMore() async {
    final current = pagination;
    if (loading || loadingMore || current == null || current.page >= current.pages) return;
    await _load(page: current.page + 1, append: true);
  }

  Future<void> _load({required int page, bool append = false}) async {
    final request = ++_requestCounter;
    error = null;
    if (append) { loadingMore = true; } else { loading = true; }
    notifyListeners();
    try {
      final result = await _service.list(status: statusFilter, direction: direction, page: page, limit: 20);
      if (request != _requestCounter) return;
      if (append) { exchanges.addAll(result.$1); } else { exchanges..clear()..addAll(result.$1); }
      pagination = result.$2;
    } on ApiException catch (exception) {
      if (request == _requestCounter) error = _message(exception);
    } finally {
      if (request == _requestCounter) {
        loading = false;
        loadingMore = false;
        notifyListeners();
      }
    }
  }

  void applyUpdate(Exchange exchange) {
    final index = exchanges.indexWhere((item) => item.id == exchange.id);
    if (index < 0) return;
    if (statusFilter != null && exchange.status != statusFilter) { exchanges.removeAt(index); } else { exchanges[index] = exchange; }
    notifyListeners();
  }
  void markReviewed(Exchange exchange) { applyUpdate(Exchange(id: exchange.id, requester: exchange.requester, receiver: exchange.receiver, offeredSkill: exchange.offeredSkill, targetSkill: exchange.targetSkill, message: exchange.message, status: exchange.status, myRole: exchange.myRole, createdAt: exchange.createdAt, updatedAt: exchange.updatedAt, respondedAt: exchange.respondedAt, completedAt: exchange.completedAt, hasReviewed: true)); }

  Future<void> respond(Exchange exchange, String status) async {
    try { applyUpdate(await _service.respond(exchange.id, status)); }
    on ApiException catch (exception) { throw ExchangeActionException(_message(exception)); }
  }

  Future<void> complete(Exchange exchange) async {
    try { applyUpdate(await _service.complete(exchange.id)); }
    on ApiException catch (exception) { throw ExchangeActionException(_message(exception)); }
  }

  static String _message(ApiException exception) => switch (exception.code) {
        'NETWORK_ERROR' => 'Impossible de joindre le serveur.',
        'INVALID_TRANSITION' => 'Cette demande a déjà été traitée. Actualisez la liste.',
        'FORBIDDEN' => 'Action non autorisée.',
        'NOT_FOUND' => 'Demande introuvable.',
        _ => 'Une erreur est survenue. Réessayez.',
      };
}
