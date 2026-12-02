import 'package:flutter/material.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/models/user.dart';
import 'package:skillswap_mobile/widgets/common/status_badge.dart';

class UserCard extends StatelessWidget {
  const UserCard({
    super.key,
    required this.user,
    required this.isCurrentUser,
    required this.updating,
    required this.onSuspend,
    required this.onReactivate,
  });

  final User user;
  final bool isCurrentUser;
  final bool updating;
  final VoidCallback onSuspend;
  final VoidCallback onReactivate;

  @override
  Widget build(BuildContext context) {
    final disabledReason = user.isAdmin
        ? 'Les comptes administrateurs ne peuvent pas être modifiés.'
        : isCurrentUser
            ? 'Vous ne pouvez pas modifier votre propre compte.'
            : null;
    final canAct = disabledReason == null && !updating;
    final date = user.createdAt == null ? '—' : _formatDate(user.createdAt!);

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    user.fullName,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                ),
                StatusBadge(status: user.status),
              ],
            ),
            const SizedBox(height: 8),
            Text(user.email),
            if (user.city case final city?) ...[
              const SizedBox(height: 4),
              Text('Ville : $city'),
            ],
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Chip(
                  label: Text(user.isAdmin ? 'Administrateur' : 'Étudiant'),
                  visualDensity: VisualDensity.compact,
                ),
                Text('Inscrit le $date'),
              ],
            ),
            const SizedBox(height: 14),
            if (updating)
              const Align(
                alignment: Alignment.centerLeft,
                child: SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
              )
            else
              Tooltip(
                message: disabledReason ?? '',
                child: OutlinedButton(
                  onPressed: canAct
                      ? (user.isSuspended ? onReactivate : onSuspend)
                      : null,
                  style: user.isSuspended
                      ? null
                      : OutlinedButton.styleFrom(
                          foregroundColor: AppColors.danger,
                          side: const BorderSide(color: AppColors.danger),
                        ),
                  child: Text(user.isSuspended ? 'Réactiver' : 'Suspendre'),
                ),
              ),
            if (disabledReason != null) ...[
              const SizedBox(height: 6),
              Text(
                disabledReason,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: AppColors.inkMuted,
                    ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  String _formatDate(DateTime date) {
    final day = date.day.toString().padLeft(2, '0');
    final month = date.month.toString().padLeft(2, '0');
    return '$day/$month/${date.year}';
  }
}
