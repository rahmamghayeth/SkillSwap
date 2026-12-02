import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/constants/skill_options.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/core/utils/text_utils.dart';
import 'package:skillswap_mobile/models/exchange.dart';
import 'package:skillswap_mobile/models/skill.dart';
import 'package:skillswap_mobile/services/exchange_service.dart';
import 'package:skillswap_mobile/services/skill_service.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';

Future<Exchange?> showProposeExchangeSheet(BuildContext context, {required String targetUserId, required String targetUserName, String? initialTargetId, String? initialOfferedId}) => showModalBottomSheet<Exchange>(
  context: context,
  isScrollControlled: true,
  showDragHandle: true,
  builder: (_) => _ProposeExchangeSheet(
    parentContext: context, targetUserId: targetUserId, targetUserName: targetUserName,
    initialTargetId: initialTargetId, initialOfferedId: initialOfferedId,
    skillService: SkillService(context.read()), exchangeService: ExchangeService(context.read()),
  ),
);

void showExchangeSentSnackBar(BuildContext context, String targetUserName) {
  final firstName = targetUserName.trim().split(RegExp(r'\\s+')).firstOrNull ?? targetUserName;
  ScaffoldMessenger.of(context).showSnackBar(SnackBar(
    content: Text('Demande envoyée à $firstName.'),
    action: SnackBarAction(label: 'Voir mes échanges', onPressed: () => context.push('/app/exchanges')),
  ));
}

class _ProposeExchangeSheet extends StatefulWidget {
  const _ProposeExchangeSheet({required this.parentContext, required this.targetUserId, required this.targetUserName, required this.initialTargetId, required this.initialOfferedId, required this.skillService, required this.exchangeService});
  final BuildContext parentContext;
  final String targetUserId;
  final String targetUserName;
  final String? initialTargetId;
  final String? initialOfferedId;
  final SkillService skillService;
  final ExchangeService exchangeService;
  @override
  State<_ProposeExchangeSheet> createState() => _ProposeExchangeSheetState();
}

class _ProposeExchangeSheetState extends State<_ProposeExchangeSheet> {
  final _messageController = TextEditingController();
  List<Skill> _targets = const [];
  List<Skill> _offered = const [];
  String? _targetId;
  String? _offeredId;
  bool _loading = true;
  bool _sending = false;
  String? _error;

  @override
  void initState() { super.initState(); _load(); }
  @override
  void dispose() { _messageController.dispose(); super.dispose(); }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final results = await Future.wait([
        widget.skillService.list(userId: widget.targetUserId, limit: 50),
        widget.skillService.list(mine: true, type: 'offered', limit: 50),
      ]);
      if (!mounted) return;
      setState(() {
        _targets = results[0].$1;
        _offered = results[1].$1;
        _targetId = _find(_targets, widget.initialTargetId)?.id ?? _targets.firstOrNull?.id;
        _offeredId = _find(_offered, widget.initialOfferedId)?.id;
        _selectSuggestedOffered();
      });
    } on ApiException catch (exception) {
      if (mounted) setState(() => _error = _errorMessage(exception));
    } finally { if (mounted) setState(() => _loading = false); }
  }

  Skill? _find(List<Skill> skills, String? id) => id == null ? null : skills.where((skill) => skill.id == id).firstOrNull;
  Skill? get _target => _find(_targets, _targetId);

  void _selectSuggestedOffered() {
    if (_offeredId != null && _find(_offered, _offeredId) != null) return;
    final target = _target;
    if (target == null) return;
    final exact = _offered.where((skill) => normalizeKey(skill.name) == normalizeKey(target.name)).firstOrNull;
    final category = _offered.where((skill) => skill.category == target.category).firstOrNull;
    _offeredId = (target.type == 'wanted' ? exact ?? category : category ?? exact)?.id ?? _offered.firstOrNull?.id;
  }

  Future<void> _send() async {
    if (_targetId == null || _offeredId == null) return;
    setState(() { _sending = true; _error = null; });
    try {
      final exchange = await widget.exchangeService.create(targetSkillId: _targetId!, offeredSkillId: _offeredId!, message: _messageController.text);
      if (mounted) Navigator.of(context).pop(exchange);
    } on ApiException catch (exception) { if (mounted) setState(() => _error = _errorMessage(exception)); }
    finally { if (mounted) setState(() => _sending = false); }
  }

  @override
  Widget build(BuildContext context) => SafeArea(child: Padding(
    padding: EdgeInsets.fromLTRB(20, 4, 20, MediaQuery.viewInsetsOf(context).bottom + 20),
    child: _loading ? const SizedBox(height: 260, child: Center(child: CircularProgressIndicator())) : SingleChildScrollView(child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
      Text('Proposer un échange', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
      const SizedBox(height: 4), Text('Avec ${widget.targetUserName}', style: const TextStyle(color: AppColors.inkSoft)),
      if (_error != null) ...[const SizedBox(height: 16), ErrorBanner(message: _error!, onRetry: _load)],
      if (_offered.isEmpty) _NoOffered(parentContext: widget.parentContext)
      else if (_targets.isEmpty) const Padding(padding: EdgeInsets.symmetric(vertical: 32), child: Center(child: Text('Cet étudiant n’a aucune annonce active.')))
      else ...[
        const SizedBox(height: 20), const Text('Annonce visée', style: TextStyle(fontWeight: FontWeight.w800)),
        for (final skill in _targets) RadioListTile<String>(contentPadding: EdgeInsets.zero, value: skill.id, groupValue: _targetId, onChanged: (value) => setState(() { _targetId = value; _selectSuggestedOffered(); }), title: Text(skill.title), subtitle: Text('${SkillOptions.types[skill.type] ?? skill.type} · ${skill.name}'), secondary: _TypeDot(type: skill.type)),
        const SizedBox(height: 12), const Text('Votre compétence proposée', style: TextStyle(fontWeight: FontWeight.w800)),
        for (final skill in _offered) RadioListTile<String>(contentPadding: EdgeInsets.zero, value: skill.id, groupValue: _offeredId, onChanged: (value) => setState(() => _offeredId = value), title: Row(children: [Flexible(child: Text(skill.title)), if (_matchesWanted(skill)) const _MatchTag()]), subtitle: Text(skill.name), secondary: _TypeDot(type: skill.type)),
        const SizedBox(height: 12), TextField(controller: _messageController, maxLength: 500, maxLines: 3, decoration: const InputDecoration(labelText: 'Message (facultatif)', alignLabelWithHint: true)),
        const SizedBox(height: 12), SizedBox(width: double.infinity, child: FilledButton(onPressed: _sending || _targetId == null || _offeredId == null ? null : _send, child: _sending ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('Envoyer la demande'))),
      ],
    ])),
  ));

  bool _matchesWanted(Skill skill) {
    final target = _target;
    return target?.type == 'wanted' && (normalizeKey(skill.name) == normalizeKey(target!.name) || skill.category == target.category);
  }
}

class _NoOffered extends StatelessWidget {
  const _NoOffered({required this.parentContext});
  final BuildContext parentContext;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.symmetric(vertical: 28), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
    const Text('Publiez d’abord une annonce « Je propose » pour pouvoir proposer un échange.'),
    const SizedBox(height: 16), FilledButton(onPressed: () { Navigator.pop(context); parentContext.push('/app/skills/new'); }, child: const Text('Publier une annonce')),
  ]));
}

class _TypeDot extends StatelessWidget { const _TypeDot({required this.type}); final String type; @override Widget build(BuildContext context) => CircleAvatar(radius: 16, backgroundColor: type == 'offered' ? AppColors.offeredBg : AppColors.wantedBg, child: Icon(type == 'offered' ? Icons.handshake_outlined : Icons.search_rounded, color: AppColors.ink, size: 18)); }
class _MatchTag extends StatelessWidget { const _MatchTag(); @override Widget build(BuildContext context) => Container(margin: const EdgeInsets.only(left: 8), padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2), decoration: BoxDecoration(color: AppColors.brandTint, borderRadius: BorderRadius.circular(8)), child: const Text('Correspond', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700))); }

String _errorMessage(ApiException error) => switch (error.code) {
  'SKILL_MISMATCH' => 'Votre compétence ne correspond pas à l’annonce visée (même nom ou même catégorie requis).',
  'DUPLICATE_EXCHANGE' => 'Vous avez déjà une demande en cours pour ces deux annonces.',
  'NOT_FOUND' => 'Cette annonce n’est plus disponible.',
  'FORBIDDEN' => 'Seuls les étudiants peuvent proposer un échange.',
  'VALIDATION_ERROR' => error.errors.map((item) => item.message).where((item) => item.isNotEmpty).join('\n').ifEmpty('Veuillez vérifier les informations saisies.'),
  'NETWORK_ERROR' => 'Impossible de joindre le serveur.',
  _ => 'Une erreur est survenue. Réessayez.',
};

extension _NullableList<T> on List<T> { T? get firstOrNull => isEmpty ? null : first; }
extension _NullableString on String { String ifEmpty(String fallback) => isEmpty ? fallback : this; }
