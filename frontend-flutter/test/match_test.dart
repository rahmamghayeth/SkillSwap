import 'package:flutter_test/flutter_test.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/match.dart';
import 'package:skillswap_mobile/models/pagination.dart';
import 'package:skillswap_mobile/models/public_user.dart';
import 'package:skillswap_mobile/providers/matching_provider.dart';
import 'package:skillswap_mobile/services/matching_service.dart';

void main() {
  group('MatchResult', () {
    test('parses mutual, one-way, and empty skills', () {
      final mutual = MatchResult.fromJson(_matchJson(matchType: 'mutual'));
      final oneWay = MatchResult.fromJson(_matchJson());
      final empty = MatchResult.fromJson(
          {'user': _userJson(), 'matchType': 'one_way', 'score': 0});
      expect(mutual.isMutual, isTrue);
      expect(mutual.canTeachYou.single.name, 'Dart');
      expect(oneWay.isMutual, isFalse);
      expect(empty.canTeachYou, isEmpty);
      expect(empty.wantsFromYou, isEmpty);
    });
  });

  group('PublicUser', () {
    test('parses names and initials', () {
      final user = PublicUser.fromJson({
        ..._userJson(),
        'createdAt': '2026-01-20T00:00:00.000Z',
        'rating': {'average': 4.5, 'count': 2}
      });
      expect(user.fullName, 'Ada Lovelace');
      expect(user.initials, 'AL');
      expect(user.ratingAverage, 4.5);
    });
  });

  group('MatchingProvider', () {
    test('loads, resets filters, and appends pages', () async {
      final service =
          _FakeMatchingRepository(pages: [_matches('1'), _matches('2')]);
      final provider = MatchingProvider(service);
      await provider.load();
      expect(provider.matches, hasLength(1));
      service.pageCount = 2;
      await provider.setMutualOnly(true);
      expect(service.lastMutualOnly, isTrue);
      expect(service.lastPage, 1);
      await provider.loadMore();
      expect(provider.matches, hasLength(2));
    });

    test('maps errors to French messages', () async {
      final provider = MatchingProvider(
          _FakeMatchingRepository(error: ApiException.network()));
      await provider.load();
      expect(provider.error, 'Impossible de joindre le serveur.');
    });
  });
}

Map<String, dynamic> _userJson() =>
    {'id': 'u1', 'firstName': 'Ada', 'lastName': 'Lovelace', 'city': 'Paris'};
Map<String, dynamic> _matchJson({String matchType = 'one_way'}) => {
      'user': _userJson(),
      'matchType': matchType,
      'score': 90,
      'canTeachYou': [_skillJson()],
      'wantsFromYou': [_skillJson()],
    };
Map<String, dynamic> _skillJson() => {
      'id': 's1',
      'name': 'Dart',
      'title': 'Dart avancé',
      'category': 'technology',
      'level': 'advanced'
    };
List<MatchResult> _matches(String id) => [
      MatchResult.fromJson({
        ..._matchJson(),
        'user': {..._userJson(), 'id': id}
      })
    ];

class _FakeMatchingRepository implements MatchingRepository {
  _FakeMatchingRepository({this.pages = const [], this.error});
  final List<List<MatchResult>> pages;
  final ApiException? error;
  int pageCount = 1;
  int lastPage = 1;
  bool lastMutualOnly = false;
  @override
  Future<(List<MatchResult>, Pagination)> list(
      {bool mutualOnly = false, int page = 1, int limit = 20}) async {
    if (error != null) throw error!;
    lastPage = page;
    lastMutualOnly = mutualOnly;
    final index = page - 1;
    return (
      index < pages.length ? pages[index] : const <MatchResult>[],
      Pagination(page: page, limit: limit, total: pageCount, pages: pageCount),
    );
  }
}
