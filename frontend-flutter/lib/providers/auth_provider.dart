import 'package:flutter/foundation.dart';
import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/core/storage/token_storage.dart';
import 'package:skillswap_mobile/models/user.dart';
import 'package:skillswap_mobile/services/auth_service.dart';

enum AuthStatus { loading, authenticated, anonymous }

class AuthProvider extends ChangeNotifier {
  AuthProvider({
    required AuthService authService,
    required TokenStorage tokenStorage,
    required ApiClient apiClient,
  })  : _authService = authService,
        _tokenStorage = tokenStorage {
    apiClient.onUnauthorized = _clearForUnauthorized;
  }

  final AuthService _authService;
  final TokenStorage _tokenStorage;

  AuthStatus status = AuthStatus.loading;
  User? user;
  bool suspended = false;

  Future<void> init() async {
    status = AuthStatus.loading;
    suspended = false;
    notifyListeners();

    final token = await _tokenStorage.read();
    if (token == null || token.isEmpty) {
      _setAnonymous();
      return;
    }

    try {
      final restoredUser = await _authService.me();
      if (restoredUser.isSuspended) {
        await _tokenStorage.delete();
        user = null;
        suspended = true;
        status = AuthStatus.anonymous;
      } else {
        user = restoredUser;
        suspended = false;
        status = AuthStatus.authenticated;
      }
      notifyListeners();
    } on ApiException catch (error) {
      if (error.status == 401) {
        await _tokenStorage.delete();
        _setAnonymous();
      } else if (error.status == 403 && error.code == 'ACCOUNT_SUSPENDED') {
        await _tokenStorage.delete();
        user = null;
        suspended = true;
        status = AuthStatus.anonymous;
        notifyListeners();
      } else {
        _setAnonymous();
      }
    }
  }

  Future<void> login({required String email, required String password}) async {
    final session = await _authService.login(email: email, password: password);
    await _storeSession(session);
  }

  Future<void> register({
    required String firstName,
    required String lastName,
    required String email,
    required String password,
    String? university,
    String? city,
  }) async {
    final session = await _authService.register(
      firstName: firstName,
      lastName: lastName,
      email: email,
      password: password,
      university: university,
      city: city,
    );
    await _storeSession(session);
  }

  Future<void> logout() async {
    try {
      await _authService.logout();
    } finally {
      await _tokenStorage.delete();
      _setAnonymous();
    }
  }

  void resetSuspended() {
    suspended = false;
    notifyListeners();
  }

  Future<void> markSuspended() async {
    await _tokenStorage.delete();
    user = null;
    suspended = true;
    status = AuthStatus.anonymous;
    notifyListeners();
  }

  void updateUser(User updatedUser) {
    user = updatedUser;
    notifyListeners();
  }

  Future<void> _storeSession((User user, String token) session) async {
    await _tokenStorage.write(session.$2);
    user = session.$1;
    suspended = user!.isSuspended;
    status = AuthStatus.authenticated;
    notifyListeners();
  }

  Future<void> _clearForUnauthorized() async {
    await _tokenStorage.delete();
    _setAnonymous();
  }

  void _setAnonymous() {
    user = null;
    suspended = false;
    status = AuthStatus.anonymous;
    notifyListeners();
  }
}
