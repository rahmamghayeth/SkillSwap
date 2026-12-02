import 'package:flutter_test/flutter_test.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/user.dart';
import 'package:skillswap_mobile/providers/admin_users_provider.dart';
import 'package:skillswap_mobile/services/admin_service.dart';

void main() {
  group('AdminUsersProvider', () {
    test('loads users and pagination', () async {
      final service = _FakeAdminUsersRepository();
      final provider = AdminUsersProvider(service);

      await provider.load();

      expect(provider.users, hasLength(1));
      expect(provider.pagination.total, 1);
      expect(provider.loading, isFalse);
    });

    test('resets to page one when the filter changes', () async {
      final service = _FakeAdminUsersRepository(
        pagination: const Pagination(page: 2, limit: 20, total: 40, pages: 2),
      );
      final provider = AdminUsersProvider(service);
      await provider.load();

      await provider.setStatusFilter('suspended');

      expect(service.lastPage, 1);
      expect(service.lastStatus, 'suspended');
      expect(provider.pagination.page, 1);
    });

    test('updates a suspended user in the list', () async {
      final service = _FakeAdminUsersRepository();
      final provider = AdminUsersProvider(service);
      await provider.load();

      await provider.setUserStatus(provider.users.single, 'suspended');

      expect(provider.users.single.status, 'suspended');
      expect(provider.message, 'Le compte a été suspendu.');
    });

    test('maps forbidden errors to French feedback', () async {
      final service = _FakeAdminUsersRepository(
        listError: const ApiException(
          status: 403,
          code: 'FORBIDDEN',
          message: 'Forbidden',
        ),
      );
      final provider = AdminUsersProvider(service);

      await provider.load();

      expect(provider.error, 'Action non autorisée sur ce compte.');
    });
  });
}

class _FakeAdminUsersRepository implements AdminUsersRepository {
  _FakeAdminUsersRepository({this.pagination, this.listError});

  final Pagination? pagination;
  final ApiException? listError;
  int lastPage = 1;
  String? lastStatus;
  final User _user = User(
    id: 'student-1',
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    role: 'student',
    status: 'active',
    createdAt: DateTime(2026, 1, 1),
  );

  @override
  Future<(List<User> users, Pagination pagination)> listUsers({
    String? q,
    String? status,
    int page = 1,
    int limit = 20,
  }) async {
    if (listError != null) {
      throw listError!;
    }
    lastPage = page;
    lastStatus = status;
    final configuredPagination = pagination;
    return (
      [_user],
      Pagination(
        page: page,
        limit: limit,
        total: configuredPagination?.total ?? 1,
        pages: configuredPagination?.pages ?? 1,
      ),
    );
  }

  @override
  Future<User> setUserStatus(
    String id,
    String status, {
    String? reason,
  }) async {
    return User(
      id: _user.id,
      firstName: _user.firstName,
      lastName: _user.lastName,
      email: _user.email,
      role: _user.role,
      status: status,
      createdAt: _user.createdAt,
    );
  }
}
