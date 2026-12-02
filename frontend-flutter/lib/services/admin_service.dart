import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/user.dart';
import 'package:skillswap_mobile/models/admin_report.dart';
import 'package:skillswap_mobile/models/admin_stats.dart';
import 'package:skillswap_mobile/models/exchange.dart';

abstract interface class AdminUsersRepository {
  Future<(List<User> users, Pagination pagination)> listUsers({
    String? q,
    String? status,
    int page,
    int limit,
  });

  Future<User> setUserStatus(
    String id,
    String status, {
    String? reason,
  });
}

abstract interface class AdminReportsRepository {
  Future<(List<AdminReport> reports, Pagination pagination)> reports({required String status, int page, int limit});
  Future<AdminReport> updateReport(String id, String status, {String? note});
}

class AdminService implements AdminUsersRepository, AdminReportsRepository {
  AdminService(this._apiClient);

  final ApiClient _apiClient;

  @override
  Future<(List<User> users, Pagination pagination)> listUsers({
    String? q,
    String? status,
    int page = 1,
    int limit = 20,
  }) async {
    final response = await _apiClient.get(
      '/admin/users',
      query: {
        if (q != null && q.trim().isNotEmpty) 'q': q.trim(),
        if (status != null && status != 'all') 'status': status,
        'page': page,
        'limit': limit.clamp(1, 50),
      },
    );
    final rawUsers = response?['users'];
    final rawPagination = response?['pagination'];
    if (rawUsers is! List || rawPagination is! Map) {
      throw const ApiException(
        status: 0,
        code: 'INVALID_RESPONSE',
        message: 'Réponse du serveur invalide.',
      );
    }
    return (
      rawUsers.whereType<Map>().map(User.fromJson).toList(growable: false),
      Pagination.fromJson(rawPagination),
    );
  }

  @override
  Future<User> setUserStatus(
    String id,
    String status, {
    String? reason,
  }) async {
    final response = await _apiClient.put(
      '/admin/users/$id',
      data: {
        'status': status,
        if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
      },
    );
    final user = response?['user'];
    if (user is Map) {
      return User.fromJson(user);
    }
    throw const ApiException(
      status: 0,
      code: 'INVALID_RESPONSE',
      message: 'Réponse du serveur invalide.',
    );
  }

  Future<AdminStats> dashboard() async {
    final response = await _apiClient.get('/admin/dashboard');
    final stats = response?['stats'];
    if (stats is Map) return AdminStats.fromJson(stats);
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }

  @override
  Future<(List<AdminReport> reports, Pagination pagination)> reports({required String status, int page = 1, int limit = 20}) async {
    final response = await _apiClient.get('/admin/reports', query: {'status': status, 'page': page, 'limit': limit.clamp(1, 50)});
    final reports = response?['reports']; final pagination = response?['pagination'];
    if (reports is List && pagination is Map) return (reports.whereType<Map>().map(AdminReport.fromJson).toList(growable: false), Pagination.fromJson(pagination));
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }

  @override
  Future<AdminReport> updateReport(String id, String status, {String? note}) async {
    final response = await _apiClient.put('/admin/reports/$id', data: {'status': status, if (note != null && note.trim().isNotEmpty) 'resolutionNote': note.trim()});
    final report = response?['report'];
    if (report is Map) return AdminReport.fromJson(report);
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }

  Future<(List<Exchange> exchanges, Pagination pagination)> exchanges({String? status, int page = 1, int limit = 20}) async {
    final response = await _apiClient.get('/admin/exchanges', query: {if (status != null && status.isNotEmpty) 'status': status, 'page': page, 'limit': limit.clamp(1, 50)});
    final exchanges = response?['exchanges']; final pagination = response?['pagination'];
    if (exchanges is List && pagination is Map) return (exchanges.whereType<Map>().map(Exchange.fromJson).toList(growable: false), Pagination.fromJson(pagination));
    throw const ApiException(status: 0, code: 'INVALID_RESPONSE', message: 'Réponse du serveur invalide.');
  }
}
