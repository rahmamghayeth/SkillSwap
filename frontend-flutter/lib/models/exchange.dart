import 'package:skillswap_mobile/models/match.dart';

class ExchangeSkill {
  const ExchangeSkill({
    required this.id,
    required this.name,
    required this.title,
    required this.category,
    required this.level,
    required this.type,
  });

  final String id;
  final String name;
  final String title;
  final String category;
  final String level;
  final String type;

  factory ExchangeSkill.fromJson(Map<dynamic, dynamic> json) => ExchangeSkill(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        title: json['title']?.toString() ?? '',
        category: json['category']?.toString() ?? 'other',
        level: json['level']?.toString() ?? '',
        type: json['type']?.toString() ?? 'offered',
      );
}

class Exchange {
  const Exchange({
    required this.id,
    required this.requester,
    required this.receiver,
    required this.offeredSkill,
    required this.targetSkill,
    required this.message,
    required this.status,
    required this.myRole,
    this.createdAt,
    this.updatedAt,
    this.respondedAt,
    this.completedAt,
    this.hasReviewed = false,
  });

  final String id;
  final UserSummary requester;
  final UserSummary receiver;
  final ExchangeSkill offeredSkill;
  final ExchangeSkill targetSkill;
  final String message;
  final String status;
  final String myRole;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final DateTime? respondedAt;
  final DateTime? completedAt;
  final bool hasReviewed;

  bool get isRequester => myRole == 'requester';
  bool get isPending => status == 'pending';
  bool get isAccepted => status == 'accepted';

  factory Exchange.fromJson(Map<dynamic, dynamic> json) {
    final requester = json['requester'];
    final receiver = json['receiver'];
    final offered = json['offeredSkill'];
    final target = json['targetSkill'];
    return Exchange(
      id: json['id']?.toString() ?? '',
      requester: requester is Map ? UserSummary.fromJson(requester) : UserSummary.fromJson(const {}),
      receiver: receiver is Map ? UserSummary.fromJson(receiver) : UserSummary.fromJson(const {}),
      offeredSkill: offered is Map ? ExchangeSkill.fromJson(offered) : ExchangeSkill.fromJson(const {}),
      targetSkill: target is Map ? ExchangeSkill.fromJson(target) : ExchangeSkill.fromJson(const {}),
      message: json['message']?.toString() ?? '',
      status: json['status']?.toString() ?? 'pending',
      myRole: json['myRole']?.toString() ?? 'requester',
      createdAt: _date(json['createdAt']),
      updatedAt: _date(json['updatedAt']),
      respondedAt: _date(json['respondedAt']),
      completedAt: _date(json['completedAt']),
      hasReviewed: json['hasReviewed'] == true,
    );
  }

  static DateTime? _date(dynamic value) => value is String ? DateTime.tryParse(value) : null;
}
