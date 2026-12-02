import 'package:flutter_test/flutter_test.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/core/utils/text_utils.dart';
import 'package:skillswap_mobile/models/exchange.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/providers/exchanges_provider.dart';
import 'package:skillswap_mobile/services/exchange_service.dart';

void main() {
  group('Exchange', () {
    test('parses pending, completed dates, and roles', () {
      final pending = Exchange.fromJson(_exchangeJson());
      final completed = Exchange.fromJson(_exchangeJson(status: 'completed', myRole: 'receiver', completedAt: '2026-02-03T00:00:00.000Z'));
      expect(pending.isPending, isTrue);
      expect(pending.isRequester, isTrue);
      expect(completed.isAccepted, isFalse);
      expect(completed.completedAt, DateTime.parse('2026-02-03T00:00:00.000Z'));
      expect(completed.isRequester, isFalse);
    });
  });

  test('normalizes names and whitespace', () {
    expect(normalizeKey(' Électronique  '), 'electronique');
    expect(normalizeKey('  Développement   Web '), 'developpement web');
  });

  group('ExchangesProvider', () {
    test('loads, resets direction, and appends pages', () async {
      final service = _FakeExchangeRepository(pages: [_exchanges('1'), _exchanges('2')], pagesCount: 2);
      final provider = ExchangesProvider(service);
      await provider.load();
      expect(provider.exchanges, hasLength(1));
      await provider.setDirection('sent');
      expect(service.lastDirection, 'sent');
      expect(service.lastPage, 1);
      await provider.loadMore();
      expect(provider.exchanges, hasLength(2));
    });

    test('updates items and removes a non-matching status', () async {
      final service = _FakeExchangeRepository(pages: [_exchanges('1')]);
      final provider = ExchangesProvider(service);
      await provider.load();
      await provider.respond(provider.exchanges.single, 'accepted');
      expect(provider.exchanges.single.status, 'accepted');
      await provider.setStatus('pending');
      await provider.complete(provider.exchanges.single);
      expect(provider.exchanges, isEmpty);
    });

    test('maps invalid transitions for card actions', () async {
      final provider = ExchangesProvider(_FakeExchangeRepository(error: const ApiException(status: 409, code: 'INVALID_TRANSITION', message: 'Invalid')));
      await provider.load();
      await expectLater(provider.complete(Exchange.fromJson(_exchangeJson())), throwsA(isA<ExchangeActionException>().having((error) => error.message, 'message', 'Cette demande a déjà été traitée. Actualisez la liste.')));
    });
  });
}

Map<String, dynamic> _exchangeJson({String status = 'pending', String myRole = 'requester', String? completedAt}) => {
  'id': 'e1',
  'requester': {'id': 'u1', 'firstName': 'Ada', 'lastName': 'Lovelace', 'city': 'Paris'},
  'receiver': {'id': 'u2', 'firstName': 'Grace', 'lastName': 'Hopper'},
  'offeredSkill': {'id': 's1', 'name': 'Dart', 'title': 'Dart avancé', 'category': 'technology', 'level': 'advanced', 'type': 'offered'},
  'targetSkill': {'id': 's2', 'name': 'Anglais', 'title': 'Anglais professionnel', 'category': 'languages', 'level': 'intermediate', 'type': 'wanted'},
  'message': 'Bonjour', 'status': status, 'myRole': myRole, 'createdAt': '2026-02-01T00:00:00.000Z', 'completedAt': completedAt,
};

List<Exchange> _exchanges(String id) => [Exchange.fromJson({..._exchangeJson(), 'id': id})];

class _FakeExchangeRepository implements ExchangeRepository {
  _FakeExchangeRepository({this.pages = const [], this.pagesCount = 1, this.error});
  final List<List<Exchange>> pages;
  final int pagesCount;
  final ApiException? error;
  int lastPage = 1;
  String? lastDirection;
  @override
  Future<(List<Exchange>, Pagination)> list({String? status, String? direction, int page = 1, int limit = 20}) async {
    if (error != null) throw error!;
    lastPage = page;
    lastDirection = direction;
    return (page <= pages.length ? pages[page - 1] : const <Exchange>[], Pagination(page: page, limit: limit, total: pagesCount, pages: pagesCount));
  }
  @override
  Future<Exchange> respond(String id, String status) async {
    if (error != null) throw error!;
    return Exchange.fromJson({..._exchangeJson(status: status), 'id': id});
  }
  @override
  Future<Exchange> complete(String id) async {
    if (error != null) throw error!;
    return Exchange.fromJson({..._exchangeJson(status: 'completed'), 'id': id});
  }
  @override
  Future<Exchange> create({required String targetSkillId, required String offeredSkillId, String? message}) async => Exchange.fromJson(_exchangeJson());
}
