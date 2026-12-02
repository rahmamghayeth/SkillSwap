import 'package:flutter_test/flutter_test.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/core/utils/validators.dart';

void main() {
  group('validators', () {
    test('validates e-mail addresses and their maximum length', () {
      expect(validateEmail('student@example.com'), isNull);
      expect(validateEmail('invalid-address'), isNotNull);
      expect(
        validateEmail('${List.filled(245, 'a').join()}@example.com'),
        isNotNull,
      );
    });

    test('enforces password boundaries', () {
      expect(validatePassword(List.filled(8, 'a').join()), isNull);
      expect(validatePassword(List.filled(72, 'a').join()), isNull);
      expect(validatePassword(List.filled(7, 'a').join()), isNotNull);
      expect(validatePassword(List.filled(73, 'a').join()), isNotNull);
    });

    test('validates required and optional profile fields', () {
      expect(validateRequiredName('Ada'), isNull);
      expect(validateRequiredName(''), isNotNull);
      expect(validateRequiredName(List.filled(61, 'a').join()), isNotNull);
      expect(validateUniversity(''), isNull);
      expect(validateUniversity(List.filled(120, 'a').join()), isNull);
      expect(validateUniversity(List.filled(121, 'a').join()), isNotNull);
      expect(validateCity('Tunis'), isNull);
      expect(validateCity(List.filled(81, 'a').join()), isNotNull);
      expect(validatePasswordConfirmation('secret123', 'secret123'), isNull);
      expect(validatePasswordConfirmation('secret123', 'different'), isNotNull);
    });
  });

  test('parses API errors with field errors', () {
    final exception = ApiException.fromBody(
      status: 400,
      body: {
        'code': 'VALIDATION_ERROR',
        'message': 'Invalid input.',
        'errors': [
          {'field': 'email', 'message': 'Already used.'},
        ],
      },
    );

    expect(exception.status, 400);
    expect(exception.code, 'VALIDATION_ERROR');
    expect(exception.message, 'Invalid input.');
    expect(exception.errors.single.field, 'email');
    expect(exception.errors.single.message, 'Already used.');
  });
}
