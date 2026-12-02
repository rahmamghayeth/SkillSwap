import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/constants/skill_options.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/core/utils/api_messages.dart';
import 'package:skillswap_mobile/core/utils/validators.dart';
import 'package:skillswap_mobile/models/skill.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/providers/my_skills_provider.dart';
import 'package:skillswap_mobile/services/skill_service.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/loading_view.dart';

class SkillFormScreen extends StatefulWidget {
  const SkillFormScreen({
    super.key,
    required this.service,
    this.skillId,
  });

  final SkillService service;
  final String? skillId;

  @override
  State<SkillFormScreen> createState() => _SkillFormScreenState();
}

class _SkillFormScreenState extends State<SkillFormScreen> {
  final _pageController = PageController();
  final _detailsFormKey = GlobalKey<FormState>();
  final _contentFormKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _titleController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _exchangeController = TextEditingController();
  final Set<String> _days = {};

  int _step = 0;
  String? _type;
  String? _category;
  String _level = 'beginner';
  String _timeSlot = 'flexible';
  String? _typeError;
  String? _categoryError;
  String? _serverError;
  Map<String, String> _fieldErrors = {};
  bool _loading = false;
  bool _notFound = false;
  bool _saving = false;

  bool get _isEditing => widget.skillId != null;

  @override
  void initState() {
    super.initState();
    if (_isEditing) _loadSkill();
  }

  Future<void> _loadSkill() async {
    setState(() => _loading = true);
    try {
      final currentUserId = context.read<AuthProvider>().user?.id;
      final skill = await widget.service.get(widget.skillId!);
      if (!mounted) return;
      if (skill.userId != currentUserId) {
        setState(() => _notFound = true);
        return;
      }
      _type = skill.type;
      _category = skill.category;
      _level = skill.level ?? 'beginner';
      _timeSlot = skill.availability?.timeSlot ?? 'flexible';
      _days
        ..clear()
        ..addAll(skill.availability?.days ?? const []);
      _nameController.text = skill.name;
      _titleController.text = skill.title;
      _descriptionController.text = skill.description ?? '';
      _exchangeController.text = skill.exchangeInReturn ?? '';
    } on ApiException catch (_) {
      if (mounted) setState(() => _notFound = true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  bool _validateStep() {
    if (_step == 0) {
      final error = validateSkillType(_type);
      setState(() => _typeError = error);
      return error == null;
    }
    if (_step == 1) {
      final categoryError = validateSkillCategory(_category);
      setState(() => _categoryError = categoryError);
      return categoryError == null && (_detailsFormKey.currentState?.validate() ?? false);
    }
    return _contentFormKey.currentState?.validate() ?? false;
  }

  void _next() {
    if (!_validateStep()) return;
    if (_step == 2) {
      _submit();
      return;
    }
    _pageController.animateToPage(
      _step + 1,
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOut,
    );
  }

  Future<void> _submit() async {
    setState(() {
      _saving = true;
      _serverError = null;
      _fieldErrors = {};
    });
    final skill = Skill(
      id: widget.skillId ?? '',
      userId: context.read<AuthProvider>().user?.id ?? '',
      name: _nameController.text.trim(),
      title: _titleController.text.trim(),
      description: _descriptionController.text.trim(),
      category: _category!,
      type: _type!,
      level: _level,
      exchangeInReturn: _exchangeController.text.trim(),
      availability: Availability(
        days: SkillOptions.days.keys.where(_days.contains).toList(),
        timeSlot: _timeSlot,
      ),
    );
    try {
      if (_isEditing) {
        await widget.service.update(skill.id, skill.toPayload(includeType: false));
      } else {
        await widget.service.create(skill.toPayload());
      }
      if (!mounted) return;
      await context.read<MySkillsProvider>().refresh();
      if (mounted) context.go('/app/skills');
    } on ApiException catch (exception) {
      if (!mounted) return;
      final fieldErrors = <String, String>{
        for (final error in exception.errors) error.field: error.message,
      };
      if (exception.code == 'DUPLICATE_SKILL') {
        fieldErrors['name'] = skillApiMessage(exception);
      }
      setState(() {
        _fieldErrors = fieldErrors;
        _serverError = fieldErrors.isEmpty ? skillApiMessage(exception) : null;
      });
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  void dispose() {
    _pageController.dispose();
    _nameController.dispose();
    _titleController.dispose();
    _descriptionController.dispose();
    _exchangeController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(body: LoadingView());
    }
    if (_notFound) {
      return Scaffold(
        appBar: AppBar(title: const Text('Annonce')),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Annonce introuvable.'),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () => context.go('/app/skills'),
                child: const Text('Voir mes annonces'),
              ),
            ],
          ),
        ),
      );
    }
    return Scaffold(
      appBar: AppBar(
        title: Text(_isEditing ? 'Modifier l’annonce' : 'Publier une annonce'),
        leading: IconButton(
          tooltip: 'Retour',
          onPressed: () => context.pop(),
          icon: const Icon(Icons.arrow_back_rounded),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            _StepIndicator(currentStep: _step),
            if (_serverError != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                child: ErrorBanner(message: _serverError!),
              ),
            Expanded(
              child: PageView(
                controller: _pageController,
                physics: const NeverScrollableScrollPhysics(),
                onPageChanged: (value) => setState(() => _step = value),
                children: [_typeStep(), _detailsStep(), _contentStep()],
              ),
            ),
            _navigationButtons(),
          ],
        ),
      ),
    );
  }

  Widget _typeStep() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Quel type d’annonce souhaitez-vous publier ?', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 16),
        for (final option in SkillOptions.types.entries) ...[
          Semantics(
            selected: _type == option.key,
            button: true,
            child: Card(
              color: _type == option.key ? AppColors.brandTint : null,
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: _isEditing
                    ? null
                    : () => setState(() {
                          _type = option.key;
                          _typeError = null;
                        }),
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Row(
                    children: [
                      Icon(option.key == 'offered' ? Icons.volunteer_activism_rounded : Icons.search_rounded),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(option.value, style: Theme.of(context).textTheme.titleMedium),
                      ),
                      if (_type == option.key) const Icon(Icons.check_circle_rounded),
                    ],
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],
        if (_isEditing)
          const Padding(
            padding: EdgeInsets.only(top: 4),
            child: Text('Le type ne peut pas être modifié.'),
          ),
        if (_typeError != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(_typeError!, style: const TextStyle(color: AppColors.danger)),
          ),
      ],
    );
  }

  Widget _detailsStep() {
    return Form(
      key: _detailsFormKey,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Précisez votre compétence', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 16),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final option in SkillOptions.categories)
                ChoiceChip(
                  avatar: Icon(option.icon, size: 18, color: option.iconColor),
                  label: Text(option.label),
                  selected: _category == option.value,
                  onSelected: (_) => setState(() {
                    _category = option.value;
                    _categoryError = null;
                  }),
                ),
            ],
          ),
          if (_categoryError != null)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(_categoryError!, style: const TextStyle(color: AppColors.danger)),
            ),
          const SizedBox(height: 20),
          TextFormField(
            controller: _nameController,
            maxLength: 100,
            validator: (value) => _fieldErrors['name'] ?? validateSkillName(value),
            decoration: const InputDecoration(labelText: 'Compétence spécifique'),
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            initialValue: _level,
            decoration: const InputDecoration(labelText: 'Niveau'),
            items: SkillOptions.levels.entries
                .map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value)))
                .toList(),
            onChanged: (value) => setState(() => _level = value ?? _level),
          ),
        ],
      ),
    );
  }

  Widget _contentStep() {
    return Form(
      key: _contentFormKey,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Décrivez votre annonce', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 16),
          TextFormField(
            controller: _titleController,
            maxLength: 120,
            validator: (value) => _fieldErrors['title'] ?? validateSkillTitle(value),
            decoration: const InputDecoration(labelText: 'Titre'),
          ),
          const SizedBox(height: 8),
          TextFormField(
            controller: _descriptionController,
            minLines: 3,
            maxLines: 5,
            maxLength: 1000,
            validator: (value) => _fieldErrors['description'] ?? validateSkillDescription(value),
            decoration: const InputDecoration(labelText: 'Description'),
          ),
          const SizedBox(height: 8),
          TextFormField(
            controller: _exchangeController,
            maxLength: 300,
            validator: (value) => _fieldErrors['exchangeInReturn'] ?? validateExchangeInReturn(value),
            decoration: const InputDecoration(labelText: 'En échange de'),
          ),
          const SizedBox(height: 12),
          Text('Disponibilités', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final day in SkillOptions.days.entries)
                FilterChip(
                  label: Text(day.value),
                  selected: _days.contains(day.key),
                  onSelected: (selected) => setState(() {
                    if (selected) {
                      _days.add(day.key);
                    } else {
                      _days.remove(day.key);
                    }
                  }),
                ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            children: [
              for (final slot in SkillOptions.timeSlots.entries)
                ChoiceChip(
                  label: Text(slot.value),
                  selected: _timeSlot == slot.key,
                  onSelected: (_) => setState(() => _timeSlot = slot.key),
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _navigationButtons() {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          if (_step > 0)
            Expanded(
              child: OutlinedButton(
                onPressed: _saving
                    ? null
                    : () => _pageController.animateToPage(
                          _step - 1,
                          duration: const Duration(milliseconds: 220),
                          curve: Curves.easeOut,
                        ),
                child: const Text('Retour'),
              ),
            ),
          if (_step > 0) const SizedBox(width: 12),
          Expanded(
            child: FilledButton(
              onPressed: _saving ? null : _next,
              child: _saving
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : Text(_step == 2 ? 'Publier' : 'Suivant'),
            ),
          ),
        ],
      ),
    );
  }
}

class _StepIndicator extends StatelessWidget {
  const _StepIndicator({required this.currentStep});

  final int currentStep;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
      child: Row(
        children: [
          for (var index = 0; index < 3; index++) ...[
            Expanded(
              child: Column(
                children: [
                  CircleAvatar(
                    radius: 14,
                    backgroundColor: index <= currentStep ? AppColors.brand : AppColors.line,
                    foregroundColor: AppColors.ink,
                    child: Text('${index + 1}'),
                  ),
                  const SizedBox(height: 4),
                  Text(['Type', 'Compétence', 'Détails'][index]),
                ],
              ),
            ),
            if (index < 2)
              Expanded(
                child: Container(
                  height: 2,
                  color: index < currentStep ? AppColors.brand : AppColors.line,
                ),
              ),
          ],
        ],
      ),
    );
  }
}
