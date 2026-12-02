import 'package:flutter/material.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';

class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final suspended = status == 'suspended';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: suspended ? const Color(0xFFFFE8E8) : AppColors.offeredBg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        suspended ? 'Suspendu' : 'Actif',
        style: TextStyle(
          color: suspended ? const Color(0xFF991B1B) : AppColors.ink,
          fontWeight: FontWeight.w700,
          fontSize: 12,
        ),
      ),
    );
  }
}
