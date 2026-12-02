import 'package:skillswap_mobile/core/network/api_client.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/user.dart';
import 'package:skillswap_mobile/models/public_user.dart';

class UserService {
  UserService(this._apiClient);

  final ApiClient _apiClient;

  Future<PublicUser> getUser(String id) async {
    final response = await _apiClient.get('/users/$id');
    final user = response?['user'];
    if (user is Map) return PublicUser.fromJson(user);
    throw const ApiException(
      status: 0,
      code: 'INVALID_RESPONSE',
      message: 'Réponse du serveur invalide.',
    );
  }

  Future<User> updateMe(Map<String, dynamic> payload) async {
    final response = await _apiClient.put('/users/me', data: payload);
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
}
