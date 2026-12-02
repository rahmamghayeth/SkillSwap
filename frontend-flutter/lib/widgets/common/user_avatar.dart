import 'package:flutter/material.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';

class UserAvatar extends StatelessWidget {
  const UserAvatar({
    super.key,
    required this.initials,
    this.profilePicture,
    this.radius = 24,
  });

  final String initials;
  final String? profilePicture;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final imageUrl = profilePicture;
    final hasImage = imageUrl != null && imageUrl.startsWith('https://');
    return CircleAvatar(
      radius: radius,
      backgroundColor: AppColors.brandTint,
      foregroundImage: hasImage ? NetworkImage(imageUrl) : null,
      onForegroundImageError: hasImage ? (_, __) {} : null,
      child: Text(
        initials.isEmpty ? '?' : initials,
        style: const TextStyle(color: AppColors.ink, fontWeight: FontWeight.w800),
      ),
    );
  }
}
