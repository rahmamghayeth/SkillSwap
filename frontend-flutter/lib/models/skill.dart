class Availability {
  const Availability({this.days = const [], this.timeSlot});

  final List<String> days;
  final String? timeSlot;

  factory Availability.fromJson(Map<dynamic, dynamic> json) {
    final rawDays = json['days'];
    return Availability(
      days: rawDays is List
          ? rawDays.map((value) => value.toString()).toList(growable: false)
          : const [],
      timeSlot: _nullableString(json['timeSlot']),
    );
  }

  Map<String, dynamic> toJson() => {
        'days': days,
        if (timeSlot != null) 'timeSlot': timeSlot,
      };
}

class SkillOwner {
  const SkillOwner({
    required this.id,
    required this.firstName,
    required this.lastName,
    this.profilePicture,
    this.university,
    this.city,
  });

  final String id;
  final String firstName;
  final String lastName;
  final String? profilePicture;
  final String? university;
  final String? city;

  String get fullName => '$firstName $lastName'.trim();

  factory SkillOwner.fromJson(Map<dynamic, dynamic> json) {
    return SkillOwner(
      id: json['id']?.toString() ?? '',
      firstName: json['firstName']?.toString() ?? '',
      lastName: json['lastName']?.toString() ?? '',
      profilePicture: _nullableString(json['profilePicture']),
      university: _nullableString(json['university']),
      city: _nullableString(json['city']),
    );
  }
}

class Skill {
  const Skill({
    required this.id,
    required this.userId,
    required this.name,
    required this.title,
    required this.category,
    required this.type,
    this.description,
    this.level,
    this.exchangeInReturn,
    this.availability,
    this.createdAt,
    this.updatedAt,
    this.owner,
  });

  final String id;
  final String userId;
  final String name;
  final String title;
  final String? description;
  final String category;
  final String type;
  final String? level;
  final String? exchangeInReturn;
  final Availability? availability;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final SkillOwner? owner;

  factory Skill.fromJson(Map<dynamic, dynamic> json) {
    final rawAvailability = json['availability'];
    final rawOwner = json['owner'];
    return Skill(
      id: json['id']?.toString() ?? '',
      userId: json['userId']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      description: _nullableString(json['description']),
      category: json['category']?.toString() ?? 'other',
      type: json['type']?.toString() ?? 'offered',
      level: _nullableString(json['level']),
      exchangeInReturn: _nullableString(json['exchangeInReturn']),
      availability: rawAvailability is Map
          ? Availability.fromJson(rawAvailability)
          : null,
      createdAt: _date(json['createdAt']),
      updatedAt: _date(json['updatedAt']),
      owner: rawOwner is Map ? SkillOwner.fromJson(rawOwner) : null,
    );
  }

  Map<String, dynamic> toPayload({bool includeType = true}) => {
        'name': name,
        'title': title,
        if (description != null) 'description': description,
        'category': category,
        if (includeType) 'type': type,
        if (level != null) 'level': level,
        if (exchangeInReturn != null) 'exchangeInReturn': exchangeInReturn,
        if (availability != null) 'availability': availability!.toJson(),
      };
}

String? _nullableString(dynamic value) {
  final text = value?.toString();
  return text == null || text.isEmpty ? null : text;
}

DateTime? _date(dynamic value) =>
    value is String ? DateTime.tryParse(value) : null;
