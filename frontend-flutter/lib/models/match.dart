import 'package:skillswap_mobile/models/skill.dart';

typedef UserSummary = SkillOwner;

class SkillSummary {
  const SkillSummary({
    required this.id,
    required this.name,
    required this.title,
    required this.category,
    required this.level,
  });

  final String id;
  final String name;
  final String title;
  final String category;
  final String level;

  factory SkillSummary.fromJson(Map<dynamic, dynamic> json) => SkillSummary(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        title: json['title']?.toString() ?? '',
        category: json['category']?.toString() ?? 'other',
        level: json['level']?.toString() ?? '',
      );
}

class MatchResult {
  const MatchResult({
    required this.user,
    required this.matchType,
    required this.score,
    required this.canTeachYou,
    required this.wantsFromYou,
  });

  final UserSummary user;
  final String matchType;
  final int score;
  final List<SkillSummary> canTeachYou;
  final List<SkillSummary> wantsFromYou;

  bool get isMutual => matchType == 'mutual';

  factory MatchResult.fromJson(Map<dynamic, dynamic> json) {
    final rawUser = json['user'];
    return MatchResult(
      user: rawUser is Map ? UserSummary.fromJson(rawUser) : UserSummary.fromJson(const {}),
      matchType: json['matchType']?.toString() ?? 'one_way',
      score: json['score'] is num
          ? (json['score'] as num).toInt()
          : int.tryParse(json['score']?.toString() ?? '') ?? 0,
      canTeachYou: _skills(json['canTeachYou']),
      wantsFromYou: _skills(json['wantsFromYou']),
    );
  }

  static List<SkillSummary> _skills(dynamic value) => value is List
      ? value.whereType<Map>().map(SkillSummary.fromJson).toList(growable: false)
      : const [];
}
