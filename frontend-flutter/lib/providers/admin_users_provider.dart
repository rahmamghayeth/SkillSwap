import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/user.dart';
import 'package:skillswap_mobile/services/admin_service.dart';

class AdminUsersProvider extends ChangeNotifier {
  AdminUsersProvider(this._service);

  final AdminUsersRepository _service;
  final int _limit = 20;
  Timer? _debounce;
  int _requestCounter = 0;

  List<User> users = const [];
  Pagination pagination = const Pagination(page: 1, limit: 20, total: 0, pages: 1);
  String query = '';
  String statusFilter = 'all';
  bool loading = false;
  String? error;
  String? message;
  final Set<String> updatingUserIds = {};

  Future<void> load() async {
    final request = ++_requestCounter;
    loading = true;
    error = null;
    notifyListeners();
    try {
      final result = await _service.listUsers(
        q: query,
        status: statusFilter,
        page: pagination.page,
        limit: _limit,
      );
      if (request != _requestCounter) {
        return;
      }
      users = result.$1;
      pagination = result.$2;
    } on ApiException catch (exception) {
      if (request != _requestCounter) {
        return;
      }
      error = _messageFor(exception);
    } finally {
      if (request == _requestCounter) {
        loading = false;
        notifyListeners();
      }
    }
  }

  void setQuery(String value) {
    query = value;
    _resetToFirstPage();
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), load);
    notifyListeners();
  }

  Future<void> setStatusFilter(String value) async {
    if (statusFilter == value) {
      return;
    }
    statusFilter = value;
    _resetToFirstPage();
    await load();
  }

  Future<void> nextPage() async {
    if (loading || pagination.page >= pagination.pages) {
      return;
    }
    pagination = Pagination(
      page: pagination.page + 1,
      limit: pagination.limit,
      total: pagination.total,
      pages: pagination.pages,
    );
    await load();
  }

  Future<void> previousPage() async {
    if (loading || pagination.page <= 1) {
      return;
    }
    pagination = Pagination(
      page: pagination.page - 1,
      limit: pagination.limit,
      total: pagination.total,
      pages: pagination.pages,
    );
    await load();
  }

  Future<void> refresh() => load();

  Future<void> setUserStatus(
    User user,
    String status, {
    String? reason,
  }) async {
    updatingUserIds.add(user.id);
    error = null;
    notifyListeners();
    try {
      final updated = await _service.setUserStatus(user.id, status, reason: reason);
      users = [
        for (final listedUser in users)
          if (listedUser.id == updated.id) updated else listedUser,
      ];
      message = status == 'suspended'
          ? 'Le compte a été suspendu.'
          : 'Le compte a été réactivé.';
    } on ApiException catch (exception) {
      error = _messageFor(exception);
    } finally {
      updatingUserIds.remove(user.id);
      notifyListeners();
    }
  }

  String? consumeMessage() {
    final value = message;
    message = null;
    return value;
  }

  void _resetToFirstPage() {
    pagination = Pagination(
      page: 1,
      limit: _limit,
      total: pagination.total,
      pages: pagination.pages,
    );
  }

  String _messageFor(ApiException exception) {
    switch (exception.code) {
      case 'FORBIDDEN':
        return 'Action non autorisée sur ce compte.';
      case 'NOT_FOUND':
        return 'Utilisateur introuvable.';
      case 'NETWORK_ERROR':
        return 'Impossible de joindre le serveur.';
      default:
        return 'Une erreur est survenue. Réessayez.';
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    super.dispose();
  }
}
