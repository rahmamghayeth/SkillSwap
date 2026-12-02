import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/user.dart';

class AuthService {
  AuthService(this._apiClient);

  final ApiClient _apiClient;

  Future<(User user, String token)> register({
    required String firstName,
    required String lastName,
    required String email,
    required String password,
    String? university,
    String? city,
  }) async {
    final response = await _apiClient.post(
      '/auth/register',
      data: {
        'firstName': firstName,
        'lastName': lastName,
        'email': email,
        'password': password,
        if (university != null && university.isNotEmpty) 'university': university,
        if (city != null && city.isNotEmpty) 'city': city,
      },
    );
    return _session(response);
  }

  Future<(User user, String token)> login({
    required String email,
    required String password,
  }) async {
    final response = await _apiClient.post(
      '/auth/login',
      data: {'email': email, 'password': password},
    );
    return _session(response);
  }

  Future<void> logout() async {
    await _apiClient.post('/auth/logout');
  }

  Future<User> me() async {
    final response = await _apiClient.get('/auth/me');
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

  (User user, String token) _session(Map<String, dynamic>? response) {
    final user = response?['user'];
    final token = response?['token'];
    if (user is Map && token is String && token.isNotEmpty) {
      return (User.fromJson(user), token);
    }
    throw const ApiException(
      status: 0,
      code: 'INVALID_RESPONSE',
      message: 'Réponse du serveur invalide.',
    );
  }
}
