class FieldError {
  const FieldError({required this.field, required this.message});

  final String field;
  final String message;

  factory FieldError.fromJson(Map<dynamic, dynamic> json) {
    return FieldError(
      field: json['field']?.toString() ?? '',
      message: json['message']?.toString() ?? '',
    );
  }
}

class ApiException implements Exception {
  const ApiException({
    required this.status,
    required this.code,
    required this.message,
    this.errors = const [],
  });

  final int status;
  final String code;
  final String message;
  final List<FieldError> errors;

  factory ApiException.fromBody({required int status, dynamic body}) {
    final data = body is Map ? body : const <String, dynamic>{};
    final rawErrors = data['errors'];
    final errors = rawErrors is List
        ? rawErrors
            .whereType<Map>()
            .map(FieldError.fromJson)
            .toList(growable: false)
        : const <FieldError>[];

    return ApiException(
      status: status,
      code: data['code']?.toString() ?? 'UNKNOWN_ERROR',
      message: data['message']?.toString() ?? 'Une erreur est survenue.',
      errors: errors,
    );
  }

  factory ApiException.network() {
    return const ApiException(
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Impossible de joindre le serveur.',
    );
  }

  @override
  String toString() => 'ApiException($status, $code, $message)';
}
