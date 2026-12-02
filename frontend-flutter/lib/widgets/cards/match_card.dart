import 'package:flutter/material.dart';
import 'package:skillswap_mobile/core/constants/skill_options.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/models/match.dart';
import 'package:skillswap_mobile/widgets/common/user_avatar.dart';

class MatchCard extends StatelessWidget {
  const MatchCard({super.key, required this.match, this.onViewProfile, this.onPropose, this.proposalDisabled = false});
  final MatchResult match;
  final VoidCallback? onViewProfile;
  final VoidCallback? onPropose;
  final bool proposalDisabled;

  @override
  Widget build(BuildContext context) {
    final location = [match.user.city, match.user.university]
        .whereType<String>()
        .where((value) => value.isNotEmpty)
        .join(' · ');
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                UserAvatar(
                    initials: _initials(match.user),
                    profilePicture: match.user.profilePicture),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(match.user.fullName,
                            style: Theme.of(context)
                                .textTheme
                                .titleMedium
                                ?.copyWith(fontWeight: FontWeight.w800)),
                        if (location.isNotEmpty)
                          Text(location,
                              style: const TextStyle(color: AppColors.inkSoft)),
                        const SizedBox(height: 6),
                        _MatchBadge(match: match),
                      ]),
                ),
              ],
            ),
            if (match.canTeachYou.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text('Peut vous apprendre',
                  style: TextStyle(fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              _SkillWrap(skills: match.canTeachYou),
            ],
            if (match.wantsFromYou.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text('Cherche à apprendre de vous',
                  style: TextStyle(fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              _SkillWrap(skills: match.wantsFromYou),
            ],
            const SizedBox(height: 20),
            Row(children: [
              Expanded(
                  child: OutlinedButton(
                      onPressed: onViewProfile,
                      child: const Text('Voir le profil'))),
              const SizedBox(width: 12),
              Expanded(child: proposalDisabled
                  ? const Tooltip(message: 'Réservé aux étudiants', child: FilledButton(onPressed: null, child: Text('Proposer un échange')))
                  : FilledButton(onPressed: onPropose, child: const Text('Proposer un échange'))),
            ]),
          ],
        ),
      ),
    );
  }

  String _initials(UserSummary user) => [user.firstName, user.lastName]
      .where((name) => name.trim().isNotEmpty)
      .map((name) => name.trim()[0].toUpperCase())
      .take(2)
      .join();
}

class _MatchBadge extends StatelessWidget {
  const _MatchBadge({required this.match});
  final MatchResult match;
  @override
  Widget build(BuildContext context) {
    final isTeach = match.canTeachYou.isNotEmpty;
    final mutual = match.isMutual;
    final label = mutual
        ? 'Échange mutuel'
        : isTeach
            ? 'Peut vous apprendre'
            : 'Intéressé par vos compétences';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: mutual || isTeach ? AppColors.offeredBg : AppColors.wantedBg,
        borderRadius: BorderRadius.circular(20),
        border: mutual || isTeach
            ? null
            : Border.all(color: const Color(0xFF7AB7FF)),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        if (mutual) ...[
          const CircleAvatar(
              radius: 8,
              backgroundColor: AppColors.brand,
              child: Icon(Icons.check, size: 12, color: AppColors.ink)),
          const SizedBox(width: 4),
        ],
        Text(label,
            style: const TextStyle(
                color: AppColors.ink, fontWeight: FontWeight.w700)),
      ]),
    );
  }
}

class _SkillWrap extends StatelessWidget {
  const _SkillWrap({required this.skills});
  final List<SkillSummary> skills;
  @override
  Widget build(BuildContext context) => Wrap(
        spacing: 8,
        runSpacing: 8,
        children: skills.map((skill) {
          final category = SkillOptions.category(skill.category);
          final level = SkillOptions.levels[skill.level] ?? skill.level;
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
            decoration: BoxDecoration(
                color: category.backgroundColor,
                borderRadius: BorderRadius.circular(18)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(category.icon, size: 16, color: category.iconColor),
              const SizedBox(width: 5),
              Text(skill.name,
                  style: const TextStyle(fontWeight: FontWeight.w700)),
              if (level.isNotEmpty) Text(' · $level'),
            ]),
          );
        }).toList(growable: false),
      );
}
