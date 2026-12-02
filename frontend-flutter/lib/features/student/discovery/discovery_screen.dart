import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/constants/skill_options.dart';
import 'package:skillswap_mobile/providers/discovery_provider.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/widgets/cards/skill_card.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/loading_view.dart';
import 'package:skillswap_mobile/widgets/common/user_profile_sheet.dart';
import 'package:skillswap_mobile/widgets/common/propose_exchange_sheet.dart';
import 'package:skillswap_mobile/widgets/common/messages_action.dart';

class DiscoveryScreen extends StatefulWidget {
  const DiscoveryScreen({super.key});

  @override
  State<DiscoveryScreen> createState() => _DiscoveryScreenState();
}

class _DiscoveryScreenState extends State<DiscoveryScreen> {
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_loadMoreWhenNeeded);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<DiscoveryProvider>().load();
    });
  }

  void _loadMoreWhenNeeded() {
    if (_scrollController.position.extentAfter < 300) {
      context.read<DiscoveryProvider>().loadMore();
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Annonces'), actions: const [MessagesAction()]),
      body: Consumer<DiscoveryProvider>(
        builder: (context, provider, child) {
          return RefreshIndicator(
            onRefresh: provider.refresh,
            child: ListView(
              controller: _scrollController,
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(16),
              children: [
                TextField(
                  controller: _searchController,
                  onChanged: provider.setQuery,
                  textInputAction: TextInputAction.search,
                  decoration: const InputDecoration(
                    labelText: 'Rechercher une compétence',
                    prefixIcon: Icon(Icons.search_rounded),
                  ),
                ),
                const SizedBox(height: 12),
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
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        key: ValueKey(provider.category),
                        initialValue: provider.category,
                        decoration: const InputDecoration(labelText: 'Catégorie'),
                        items: [
                          const DropdownMenuItem<String>(value: null, child: Text('Toutes les catégories')),
                          ...SkillOptions.categories.map((category) => DropdownMenuItem<String>(value: category.value, child: Text(category.label))),
                        ],
                        onChanged: provider.setCategory,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        key: ValueKey(provider.level),
                        initialValue: provider.level,
                        decoration: const InputDecoration(labelText: 'Niveau'),
                        items: [
                          const DropdownMenuItem<String>(value: null, child: Text('Tous les niveaux')),
                          ...SkillOptions.levels.entries.map((entry) => DropdownMenuItem<String>(value: entry.key, child: Text(entry.value))),
                        ],
                        onChanged: provider.setLevel,
                      ),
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
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 72),
                    child: Center(child: Text('Aucune annonce ne correspond à votre recherche')),
                  )
                else ...[
                  for (final skill in provider.skills) ...[
                    SkillCard(
                      skill: skill,
                      onOwnerTap: skill.owner == null ? null : () => showUserProfileSheet(context, skill.owner!.id),
                      proposalDisabled: context.read<AuthProvider>().user?.isAdmin ?? false,
                      onPropose: skill.owner == null ? null : () async {
                        final exchange = await showProposeExchangeSheet(context,
                          targetUserId: skill.owner!.id,
                          targetUserName: skill.owner!.fullName,
                          initialTargetId: skill.id,
                        );
                        if (exchange != null && context.mounted) showExchangeSentSnackBar(context, skill.owner!.fullName);
                      },
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (provider.loadingMore)
                    const Padding(
                      padding: EdgeInsets.all(16),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }
}
