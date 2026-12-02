import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/core/utils/api_messages.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/skill.dart';
import 'package:skillswap_mobile/services/skill_service.dart';

class DiscoveryProvider extends ChangeNotifier {
  DiscoveryProvider(this._service);

  final SkillService _service;
  final List<Skill> skills = [];
  Pagination? pagination;
  String query = '';
  String typeFilter = 'all';
  String? category;
  String? level;
  bool loading = false;
  bool loadingMore = false;
  String? error;
  Timer? _queryTimer;
  int _requestCounter = 0;

  Future<void> load() => _load(page: 1);

  void setQuery(String value) {
    query = value;
    _requestCounter++;
    _queryTimer?.cancel();
    _queryTimer = Timer(const Duration(milliseconds: 300), load);
    notifyListeners();
  }

  void setType(String value) {
    if (typeFilter == value) return;
    typeFilter = value;
    load();
  }

  void setCategory(String? value) {
    if (category == value) return;
    category = value;
    load();
  }

  void setLevel(String? value) {
    if (level == value) return;
    level = value;
    load();
  }

  Future<void> refresh() => load();

  Future<void> loadMore() async {
    final current = pagination;
    if (loading || loadingMore || current == null || current.page >= current.pages) {
      return;
    }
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
      final result = await _service.list(
        q: query.trim(),
        category: category,
        level: level,
        type: typeFilter == 'all' ? null : typeFilter,
        page: page,
        limit: 20,
      );
      if (request != _requestCounter) return;
      if (append) {
        skills.addAll(result.$1);
      } else {
        skills
          ..clear()
          ..addAll(result.$1);
      }
      pagination = result.$2;
    } on ApiException catch (exception) {
      if (request == _requestCounter) error = skillApiMessage(exception);
    } finally {
      if (request == _requestCounter) {
        loading = false;
        loadingMore = false;
        notifyListeners();
      }
    }
  }

  @override
  void dispose() {
    _queryTimer?.cancel();
    super.dispose();
  }
}
