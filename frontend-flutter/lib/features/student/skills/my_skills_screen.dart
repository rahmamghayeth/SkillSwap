import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/models/skill.dart';
import 'package:skillswap_mobile/providers/my_skills_provider.dart';
import 'package:skillswap_mobile/widgets/cards/skill_card.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/loading_view.dart';
import 'package:skillswap_mobile/widgets/common/messages_action.dart';

class MySkillsScreen extends StatefulWidget {
  const MySkillsScreen({super.key});

  @override
  State<MySkillsScreen> createState() => _MySkillsScreenState();
}

class _MySkillsScreenState extends State<MySkillsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<MySkillsProvider>().load();
    });
  }

  Future<void> _confirmDelete(Skill skill) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Supprimer cette annonce ?'),
        content: const Text('Cette action est définitive.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Supprimer'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    final deleted = await context.read<MySkillsProvider>().delete(skill);
    if (!mounted) return;
    if (deleted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Annonce supprimée.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Mes annonces'), actions: const [MessagesAction()]),
      floatingActionButton: FloatingActionButton.extended(
        tooltip: 'Publier une annonce',
        onPressed: () => context.push('/app/skills/new'),
        icon: const Icon(Icons.add_rounded),
        label: const Text('Publier'),
      ),
      body: Consumer<MySkillsProvider>(
        builder: (context, provider, child) => RefreshIndicator(
          onRefresh: provider.refresh,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(16),
            children: [
              Wrap(
                spacing: 8,
                children: [
                  for (final filter in const [
                    ('all', 'Tous'),
                    ('offered', 'Je propose'),
                    ('wanted', 'Je cherche'),
                  ])
                    ChoiceChip(
                      label: Text(filter.$2),
                      selected: provider.typeFilter == filter.$1,
                      onSelected: (_) => provider.setType(filter.$1),
                    ),
                ],
              ),
              const SizedBox(height: 16),
              if (provider.error != null) ...[
                ErrorBanner(message: provider.error!, onRetry: provider.load),
                const SizedBox(height: 16),
              ],
              if (provider.loading && provider.skills.isEmpty)
                const SizedBox(height: 280, child: LoadingView())
              else if (provider.skills.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 72),
                  child: Column(
                    children: [
                      const Icon(Icons.post_add_rounded, size: 48),
                      const SizedBox(height: 12),
                      const Text('Vous n’avez pas encore publié d’annonce.'),
                      const SizedBox(height: 12),
                      FilledButton(
                        onPressed: () => context.push('/app/skills/new'),
                        child: const Text('Publier une annonce'),
                      ),
                    ],
                  ),
                )
              else
                for (final skill in provider.skills) ...[
                  SkillCard(
                    skill: skill,
                    onEdit: () => context.push('/app/skills/${skill.id}/edit'),
                    onDelete: () => _confirmDelete(skill),
                  ),
                  const SizedBox(height: 12),
                ],
            ],
          ),
        ),
      ),
    );
  }
}
