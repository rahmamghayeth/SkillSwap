class PublicUser {
  const PublicUser({
    required this.id,
    required this.firstName,
    required this.lastName,
    this.profilePicture,
    this.bio,
    this.university,
    this.city,
    this.createdAt,
    required this.ratingAverage,
    required this.ratingCount,
  });

  final String id;
  final String firstName;
  final String lastName;
  final String? profilePicture;
  final String? bio;
  final String? university;
  final String? city;
  final DateTime? createdAt;
  final double ratingAverage;
  final int ratingCount;

  String get fullName => '$firstName $lastName'.trim();
  String get initials => [firstName, lastName]
      .where((name) => name.trim().isNotEmpty)
      .map((name) => name.trim()[0].toUpperCase())
      .take(2)
      .join();

  factory PublicUser.fromJson(Map<dynamic, dynamic> json) {
    final rating = json['rating'];
    return PublicUser(
      id: json['id']?.toString() ?? '',
      firstName: json['firstName']?.toString() ?? '',
      lastName: json['lastName']?.toString() ?? '',
      profilePicture: _text(json['profilePicture']),
      bio: _text(json['bio']),
      university: _text(json['university']),
      city: _text(json['city']),
      createdAt: json['createdAt'] is String ? DateTime.tryParse(json['createdAt'] as String) : null,
      ratingAverage: rating is Map ? _double(rating['average']) : 0,
      ratingCount: rating is Map ? _int(rating['count']) : 0,
    );
  }

  static String? _text(dynamic value) {
    final text = value?.toString().trim();
    return text == null || text.isEmpty ? null : text;
  }

  static double _double(dynamic value) => value is num ? value.toDouble() : double.tryParse('$value') ?? 0;
  static int _int(dynamic value) => value is num ? value.toInt() : int.tryParse('$value') ?? 0;
}
