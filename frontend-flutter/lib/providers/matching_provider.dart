import 'package:flutter/foundation.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/match.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/services/matching_service.dart';

class MatchingProvider extends ChangeNotifier {
  MatchingProvider(this._service);

  final MatchingRepository _service;
  final List<MatchResult> matches = [];
  Pagination? pagination;
  bool mutualOnly = false;
  bool loading = false;
  bool loadingMore = false;
  String? error;
  int _requestCounter = 0;

  Future<void> load() => _load(page: 1);

  Future<void> setMutualOnly(bool value) async {
    if (mutualOnly == value) return;
    mutualOnly = value;
    await load();
  }

  Future<void> refresh() => load();

  Future<void> loadMore() async {
    final current = pagination;
    if (loading || loadingMore || current == null || current.page >= current.pages) return;
    await _load(page: current.page + 1, append: true);
  }

  Future<void> _load({required int page, bool append = false}) async {
    final request = ++_requestCounter;
    error = null;
    if (append) {
      loadingMore = true;
    } else {
      loading = true;
    }
    notifyListeners();
    try {
      final result = await _service.list(mutualOnly: mutualOnly, page: page, limit: 20);
      if (request != _requestCounter) return;
      if (append) {
        matches.addAll(result.$1);
      } else {
        matches
          ..clear()
          ..addAll(result.$1);
      }
      pagination = result.$2;
    } on ApiException catch (exception) {
      if (request == _requestCounter) {
        error = exception.code == 'NETWORK_ERROR'
            ? 'Impossible de joindre le serveur.'
            : 'Une erreur est survenue. Réessayez.';
      }
    } finally {
      if (request == _requestCounter) {
        loading = false;
        loadingMore = false;
        notifyListeners();
      }
    }
  }
}
