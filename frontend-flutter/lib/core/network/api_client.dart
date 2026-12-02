import 'dart:async';

import 'package:dio/dio.dart';
import 'package:skillswap_mobile/core/config/app_config.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/core/storage/token_storage.dart';

class ApiClient {
  ApiClient(this._tokenStorage) {
    _dio = Dio(
      BaseOptions(
        baseUrl: AppConfig.apiBaseUrl,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 15),
        headers: const {
          'Content-Type': 'application/json',
          'X-Client-Platform': 'mobile',
        },
      ),
    );
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _tokenStorage.read();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
      ),
    );
  }

  final TokenStorage _tokenStorage;
  late final Dio _dio;

  Future<void> Function()? onUnauthorized;

  Future<Map<String, dynamic>?> get(
    String path, {
    Map<String, dynamic>? query,
  }) {
    return _request(
      path,
      () => _dio.get<dynamic>(path, queryParameters: query),
    );
  }

  Future<Map<String, dynamic>?> post(
    String path, {
    Map<String, dynamic>? query,
    Object? data,
  }) {
    return _request(
      path,
      () => _dio.post<dynamic>(path, queryParameters: query, data: data),
    );
  }

  Future<Map<String, dynamic>?> put(
    String path, {
    Map<String, dynamic>? query,
    Object? data,
  }) {
    return _request(
      path,
      () => _dio.put<dynamic>(path, queryParameters: query, data: data),
    );
  }

  Future<Map<String, dynamic>?> delete(
    String path, {
    Map<String, dynamic>? query,
  }) {
    return _request(
      path,
      () => _dio.delete<dynamic>(path, queryParameters: query),
    );
  }

  Future<Map<String, dynamic>?> _request(
    String path,
    Future<Response<dynamic>> Function() request,
  ) async {
    try {
      final response = await request();
      if (response.statusCode == 204 || response.data == null) {
        return null;
      }
      final data = response.data;
      if (data is Map) {
        return Map<String, dynamic>.from(data);
      }
      throw const ApiException(
        status: 0,
        code: 'INVALID_RESPONSE',
        message: 'Réponse du serveur invalide.',
      );
    } on DioException catch (error) {
      final exception = _exceptionFromDio(error);
      if (exception.status == 401 &&
          exception.code == 'UNAUTHENTICATED' &&
          !path.startsWith('/auth/')) {
        await onUnauthorized?.call();
      }
      throw exception;
    }
  }

  ApiException _exceptionFromDio(DioException error) {
    final response = error.response;
    if (response == null) {
      return ApiException.network();
    }
    return ApiException.fromBody(
      status: response.statusCode ?? 0,
      body: response.data,
    );
  }
}
