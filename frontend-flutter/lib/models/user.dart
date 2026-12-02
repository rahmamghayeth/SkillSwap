class User {
  const User({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.email,
    required this.role,
    required this.status,
    this.profilePicture,
    this.bio,
    this.university,
    this.city,
    this.createdAt,
    this.updatedAt,
    this.suspendedAt,
    this.suspensionReason,
  });

  final String id;
  final String firstName;
  final String lastName;
  final String email;
  final String role;
  final String status;
  final String? profilePicture;
  final String? bio;
  final String? university;
  final String? city;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final DateTime? suspendedAt;
  final String? suspensionReason;

  String get fullName => '$firstName $lastName'.trim();
  bool get isAdmin => role == 'admin';
  bool get isSuspended => status == 'suspended';

  factory User.fromJson(Map<dynamic, dynamic> json) {
    return User(
      id: json['id']?.toString() ?? '',
      firstName: json['firstName']?.toString() ?? '',
      lastName: json['lastName']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      role: json['role']?.toString() ?? 'student',
      status: json['status']?.toString() ?? 'active',
      profilePicture: _nullableString(json['profilePicture']),
      bio: _nullableString(json['bio']),
      university: _nullableString(json['university']),
      city: _nullableString(json['city']),
      createdAt: _date(json['createdAt']),
      updatedAt: _date(json['updatedAt']),
      suspendedAt: _date(json['suspendedAt']),
      suspensionReason: _nullableString(json['suspensionReason']),
    );
  }

  static String? _nullableString(dynamic value) {
    final text = value?.toString();
    return text == null || text.isEmpty ? null : text;
  }

  static DateTime? _date(dynamic value) {
    if (value is! String) {
      return null;
    }
    return DateTime.tryParse(value);
  }
}
