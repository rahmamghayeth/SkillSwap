import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class TokenStorage {
  TokenStorage({FlutterSecureStorage? secureStorage})
      : _secureStorage =
            secureStorage ??
                const FlutterSecureStorage(aOptions: AndroidOptions());

  static const _key = 'skillswap_token';

  final FlutterSecureStorage _secureStorage;
  String? _cachedToken;
  bool _hasLoaded = false;

  Future<String?> read() async {
    if (_hasLoaded) {
      return _cachedToken;
    }
    _cachedToken = await _secureStorage.read(key: _key);
    _hasLoaded = true;
    return _cachedToken;
  }

  Future<void> write(String token) async {
    await _secureStorage.write(key: _key, value: token);
    _cachedToken = token;
    _hasLoaded = true;
  }

  Future<void> delete() async {
    await _secureStorage.delete(key: _key);
    _cachedToken = null;
    _hasLoaded = true;
  }
}
