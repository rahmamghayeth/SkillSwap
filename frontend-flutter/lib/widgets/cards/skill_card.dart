import 'package:flutter/material.dart';
import 'package:skillswap_mobile/core/constants/skill_options.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/models/skill.dart';

enum _SkillCardAction { edit, delete }

class SkillCard extends StatelessWidget {
  const SkillCard({
    super.key,
    required this.skill,
    this.onEdit,
    this.onDelete,
    this.onOwnerTap,
    this.onPropose,
    this.proposalDisabled = false,
  });

  final Skill skill;
  final VoidCallback? onEdit;
  final VoidCallback? onDelete;
  final VoidCallback? onOwnerTap;
  final VoidCallback? onPropose;
  final bool proposalDisabled;

  @override
  Widget build(BuildContext context) {
    final category = SkillOptions.category(skill.category);
    final hasActions = onEdit != null || onDelete != null;
    final availability = skill.availability;
    final shortDays = availability?.days
            .map((day) => SkillOptions.shortDays[day] ?? day)
            .join(', ') ??
        '';
    final slot = availability?.timeSlot == null
        ? ''
        : SkillOptions.timeSlots[availability!.timeSlot] ?? availability.timeSlot!;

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
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: category.backgroundColor,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(category.icon, color: category.iconColor),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      _TypeBadge(type: skill.type),
                      if (skill.level != null)
                        Chip(
                          label: Text(SkillOptions.levels[skill.level] ?? skill.level!),
                          visualDensity: VisualDensity.compact,
                        ),
                    ],
                  ),
                ),
                if (hasActions)
                  PopupMenuButton<_SkillCardAction>(
                    tooltip: 'Actions de l’annonce',
                    onSelected: (action) {
                      if (action == _SkillCardAction.edit) onEdit?.call();
                      if (action == _SkillCardAction.delete) onDelete?.call();
                    },
                    itemBuilder: (context) => [
                      if (onEdit != null)
                        const PopupMenuItem(
                          value: _SkillCardAction.edit,
                          child: Text('Modifier'),
                        ),
                      if (onDelete != null)
                        const PopupMenuItem(
                          value: _SkillCardAction.delete,
                          child: Text('Supprimer'),
                        ),
                    ],
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              skill.title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
            ),
            const SizedBox(height: 4),
            Text(
              skill.name,
              style: const TextStyle(
                color: AppColors.inkSoft,
                fontWeight: FontWeight.w600,
              ),
            ),
            if (skill.description != null) ...[
              const SizedBox(height: 8),
              Text(skill.description!, maxLines: 3, overflow: TextOverflow.ellipsis),
            ],
            if (skill.exchangeInReturn != null) ...[
              const SizedBox(height: 10),
              Text('En échange : ${skill.exchangeInReturn!}'),
            ],
            if (shortDays.isNotEmpty || slot.isNotEmpty) ...[
              const SizedBox(height: 10),
              InkWell(
                onTap: onOwnerTap,
                borderRadius: BorderRadius.circular(8),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Row(
                children: [
                  const Icon(Icons.schedule_rounded, size: 18, color: AppColors.inkMuted),
                  const SizedBox(width: 6),
                  Expanded(child: Text([shortDays, slot].where((item) => item.isNotEmpty).join(' · '))),
                ],
                  ),
                ),
              ),
            ],
            if (skill.owner != null) ...[
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 12),
                child: Divider(height: 1),
              ),
              Row(
                children: [
                  const Icon(Icons.person_outline_rounded, size: 18, color: AppColors.inkMuted),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      [
                        skill.owner!.fullName,
                        if (skill.owner!.city != null) skill.owner!.city!,
                      ].where((item) => item.isNotEmpty).join(' · '),
                    ),
                  ),
                ],
              ),
            ],
            if (onPropose != null || proposalDisabled) ...[
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: proposalDisabled
                    ? const Tooltip(message: 'Réservé aux étudiants', child: FilledButton(onPressed: null, child: Text('Proposer un échange')))
                    : FilledButton(onPressed: onPropose, child: const Text('Proposer un échange')),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _TypeBadge extends StatelessWidget {
  const _TypeBadge({required this.type});

  final String type;

  @override
  Widget build(BuildContext context) {
    final offered = type == 'offered';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: offered ? AppColors.offeredBg : AppColors.wantedBg,
        borderRadius: BorderRadius.circular(20),
        border: offered ? null : Border.all(color: const Color(0xFF7AB7FF)),
      ),
      child: Text(
        SkillOptions.types[type] ?? type,
        style: const TextStyle(color: AppColors.ink, fontWeight: FontWeight.w700),
      ),
    );
  }
}
