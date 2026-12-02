import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/constants/skill_options.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/models/exchange.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/widgets/common/user_avatar.dart';
import 'package:skillswap_mobile/widgets/common/user_profile_sheet.dart';
import 'package:skillswap_mobile/widgets/common/review_sheet.dart';
import 'package:skillswap_mobile/providers/exchanges_provider.dart';

class ExchangeCard extends StatefulWidget {
  const ExchangeCard({super.key, required this.exchange, required this.onRespond, required this.onComplete});
  final Exchange exchange;
  final Future<void> Function(String status) onRespond;
  final Future<void> Function() onComplete;
  @override
  State<ExchangeCard> createState() => _ExchangeCardState();
}

class _ExchangeCardState extends State<ExchangeCard> {
  bool _acting = false;
  String? _error;

  Future<void> _confirm(String title, String content, Future<void> Function() action) async {
    final confirmed = await showDialog<bool>(context: context, builder: (dialogContext) => AlertDialog(
      title: Text(title), content: Text(content), actions: [
        TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Retour')),
        FilledButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('Confirmer')),
      ],
    ));
    if (confirmed != true || !mounted) return;
    setState(() { _acting = true; _error = null; });
    try { await action(); } catch (error) { if (mounted) setState(() => _error = error.toString().replaceFirst('ExchangeActionException: ', '')); }
    if (mounted) setState(() => _acting = false);
  }

  Future<void> _startConversation(String participantId) async {
    setState(() => _error = null);
    final router = GoRouter.of(context);
    try {
      final conversation = await context.read<ConversationsProvider>().startConversation(participantId);
      if (mounted) router.push('/app/messages/${conversation.id}');
    } on ApiException catch (exception) {
      if (mounted) setState(() => _error = exception.code == 'NOT_FOUND' ? 'Cet étudiant n’est pas disponible.' : 'Impossible de démarrer la conversation.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final exchange = widget.exchange;
    final other = exchange.isRequester ? exchange.receiver : exchange.requester;
    final canMessage = !(context.watch<AuthProvider>().user?.isAdmin ?? true);
    final category = SkillOptions.category(exchange.offeredSkill.category);
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            InkWell(
              onTap: () => showUserProfileSheet(context, other.id),
              borderRadius: BorderRadius.circular(28),
              child: UserAvatar(initials: _initials(other.firstName, other.lastName), profilePicture: other.profilePicture),
            ),
            const SizedBox(width: 12),
            Expanded(child: InkWell(
              onTap: () => showUserProfileSheet(context, other.id),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [Expanded(child: Text(other.fullName, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800))), if (canMessage) TextButton(onPressed: () => _startConversation(other.id), child: const Text('Écrire'))]),
                if (other.city != null && other.city!.isNotEmpty) Text(other.city!, style: const TextStyle(color: AppColors.inkSoft)),
                Text(exchange.isRequester ? 'Demande envoyée' : 'Demande reçue', style: const TextStyle(color: AppColors.inkSoft)),
              ]),
            )),
            _ExchangeStatusBadge(status: exchange.status),
          ]),
          const SizedBox(height: 16),
          _SkillBlock(label: 'Compétence proposée', skill: exchange.offeredSkill, categoryIcon: category.icon, iconColor: category.iconColor, background: category.backgroundColor),
          const SizedBox(height: 10),
          _SkillBlock(label: 'Annonce visée', skill: exchange.targetSkill, categoryIcon: SkillOptions.category(exchange.targetSkill.category).icon, iconColor: SkillOptions.category(exchange.targetSkill.category).iconColor, background: SkillOptions.category(exchange.targetSkill.category).backgroundColor, showType: true),
          if (exchange.message.trim().isNotEmpty) ...[
            const SizedBox(height: 12),
            Text('« ${exchange.message} »', style: const TextStyle(color: AppColors.inkSoft, fontStyle: FontStyle.italic)),
          ],
          const SizedBox(height: 12),
          Text(_dates(exchange), style: const TextStyle(color: AppColors.inkMuted, fontSize: 12)),
          if (_error != null) ...[const SizedBox(height: 10), Text(_error!, style: const TextStyle(color: Color(0xFFB91C1C)))],
          if (_hasActions(exchange)) ...[
            const SizedBox(height: 16),
            _actions(exchange),
          ],
          if (exchange.status == 'completed') ...[const SizedBox(height: 16), exchange.hasReviewed ? const Text('Avis envoyé', style: TextStyle(color: AppColors.inkMuted)) : FilledButton(onPressed: () async { final done = await showReviewSheet(context, exchange); if (done == true && mounted) context.read<ExchangesProvider>().markReviewed(exchange); }, child: const Text('Laisser un avis'))],
        ]),
      ),
    );
  }

  bool _hasActions(Exchange exchange) => exchange.isAccepted || exchange.isPending;
  Widget _actions(Exchange exchange) {
    final waiting = _acting;
    if (exchange.isPending && !exchange.isRequester) {
      return Row(children: [
        Expanded(child: FilledButton(onPressed: waiting ? null : () => _confirm('Accepter cette demande ?', 'Vous pourrez marquer l’échange comme terminé ensuite.', () => widget.onRespond('accepted')), child: waiting ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('Accepter'))),
        const SizedBox(width: 12),
        Expanded(child: OutlinedButton(onPressed: waiting ? null : () => _confirm('Refuser cette demande ?', 'Cette action ne peut pas être annulée.', () => widget.onRespond('rejected')), child: const Text('Refuser'))),
      ]);
    }
    if (exchange.isPending) return OutlinedButton(onPressed: waiting ? null : () => _confirm('Annuler la demande ?', 'Cette action ne peut pas être annulée.', () => widget.onRespond('cancelled')), child: waiting ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('Annuler la demande'));
    return FilledButton(onPressed: waiting ? null : () => _confirm('Marquer comme terminé ?', 'Confirmez que cet échange est terminé.', widget.onComplete), child: waiting ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('Marquer comme terminé'));
  }

  String _dates(Exchange exchange) {
    final dates = <String>[];
    if (exchange.createdAt != null) dates.add('Envoyée le ${_format(exchange.createdAt!)}');
    if (exchange.respondedAt != null) dates.add('Répondue le ${_format(exchange.respondedAt!)}');
    if (exchange.completedAt != null) dates.add('Terminée le ${_format(exchange.completedAt!)}');
    return dates.join(' · ');
  }
  String _format(DateTime value) => '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year}';
  String _initials(String first, String last) => [first, last].where((value) => value.trim().isNotEmpty).map((value) => value.trim()[0].toUpperCase()).take(2).join();
}

class _ExchangeStatusBadge extends StatelessWidget {
  const _ExchangeStatusBadge({required this.status});
  final String status;
  @override
  Widget build(BuildContext context) {
    final colors = SkillOptions.exchangeStatusColors[status] ?? SkillOptions.exchangeStatusColors['pending']!;
    return Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5), decoration: BoxDecoration(color: colors.background, borderRadius: BorderRadius.circular(16), border: colors.border == null ? null : Border.all(color: colors.border!)), child: Row(mainAxisSize: MainAxisSize.min, children: [
      if (status == 'completed') ...[const CircleAvatar(radius: 7, backgroundColor: AppColors.brand, child: Icon(Icons.check, size: 10, color: AppColors.ink)), const SizedBox(width: 4)],
      Text(SkillOptions.exchangeStatuses[status] ?? status, style: TextStyle(color: colors.text, fontSize: 12, fontWeight: FontWeight.w700)),
    ]));
  }
}

class _SkillBlock extends StatelessWidget {
  const _SkillBlock({required this.label, required this.skill, required this.categoryIcon, required this.iconColor, required this.background, this.showType = false});
  final String label;
  final ExchangeSkill skill;
  final IconData categoryIcon;
  final Color iconColor;
  final Color background;
  final bool showType;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(10), decoration: BoxDecoration(color: AppColors.canvas, borderRadius: BorderRadius.circular(8)),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Container(width: 38, height: 38, decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(8)), child: Icon(categoryIcon, color: iconColor)),
      const SizedBox(width: 10), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: const TextStyle(color: AppColors.inkMuted, fontSize: 12)),
        Text(skill.title, style: const TextStyle(fontWeight: FontWeight.w800)),
        Text([skill.name, SkillOptions.levels[skill.level] ?? skill.level].where((value) => value.isNotEmpty).join(' · '), style: const TextStyle(color: AppColors.inkSoft)),
        if (showType) Padding(padding: const EdgeInsets.only(top: 4), child: Text(SkillOptions.types[skill.type] ?? skill.type, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12))),
      ])),
    ]),
  );
}
