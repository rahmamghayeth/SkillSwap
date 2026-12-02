import 'package:flutter/foundation.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/core/utils/api_messages.dart';
import 'package:skillswap_mobile/models/skill.dart';
import 'package:skillswap_mobile/services/skill_service.dart';

class MySkillsProvider extends ChangeNotifier {
  MySkillsProvider(this._service);

  final SkillService _service;
  final List<Skill> skills = [];
  String typeFilter = 'all';
  bool loading = false;
  String? error;

  Future<void> load() async {
    loading = true;
    error = null;
    notifyListeners();
    try {
      final result = await _service.list(
        mine: true,
        type: typeFilter == 'all' ? null : typeFilter,
        page: 1,
        limit: 50,
      );
      skills
        ..clear()
        ..addAll(result.$1);
    } on ApiException catch (exception) {
      error = skillApiMessage(exception);
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  void setType(String value) {
    if (typeFilter == value) return;
    typeFilter = value;
    load();
  }

  Future<void> refresh() => load();

  Future<bool> delete(Skill skill) async {
    error = null;
    try {
      await _service.delete(skill.id);
      skills.removeWhere((item) => item.id == skill.id);
      notifyListeners();
      return true;
    } on ApiException catch (exception) {
      error = skillApiMessage(exception);
      notifyListeners();
      return false;
    }
  }
}
