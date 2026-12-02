import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/features/admin/users/widgets/suspend_dialog.dart';
import 'package:skillswap_mobile/features/admin/users/widgets/user_card.dart';
import 'package:skillswap_mobile/providers/admin_users_provider.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/loading_view.dart';

class AdminUsersScreen extends StatefulWidget {
  const AdminUsersScreen({super.key});

  @override
  State<AdminUsersScreen> createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends State<AdminUsersScreen> {
  final _searchController = TextEditingController();
  late final AdminUsersProvider _provider;

  @override
  void initState() {
    super.initState();
    _provider = context.read<AdminUsersProvider>();
    _provider.addListener(_showSuccessMessage);
  }

  @override
  void dispose() {
    _provider.removeListener(_showSuccessMessage);
    _searchController.dispose();
    super.dispose();
  }

  void _showSuccessMessage() {
    final message = _provider.consumeMessage();
    if (message != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
    }
  }

  Future<void> _changeStatus(
    BuildContext context,
    AdminUsersProvider provider,
    int index,
  ) async {
    final user = provider.users[index];
    if (user.isSuspended) {
      if (await showReactivateDialog(context)) {
        await provider.setUserStatus(user, 'active');
      }
      return;
    }
    final result = await showSuspendDialog(context);
    if (result.$1) {
      await provider.setUserStatus(user, 'suspended', reason: result.$2);
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentUserId = context.watch<AuthProvider>().user?.id;
    return Scaffold(
      appBar: AppBar(title: const Text('Utilisateurs')),
      body: Consumer<AdminUsersProvider>(
        builder: (context, provider, child) {
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                child: TextField(
                  controller: _searchController,
                  onChanged: provider.setQuery,
                  decoration: InputDecoration(
                    hintText: 'Rechercher un nom ou un e-mail',
                    prefixIcon: const Icon(Icons.search_rounded),
                    suffixIcon: _searchController.text.isEmpty
                        ? null
                        : IconButton(
                            tooltip: 'Effacer la recherche',
                            onPressed: () {
                              _searchController.clear();
                              provider.setQuery('');
                            },
                            icon: const Icon(Icons.clear_rounded),
                          ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'all', label: Text('Tous')),
                    ButtonSegment(value: 'active', label: Text('Actifs')),
                    ButtonSegment(value: 'suspended', label: Text('Suspendus')),
                  ],
                  selected: {provider.statusFilter},
                  onSelectionChanged: (selection) {
                    provider.setStatusFilter(selection.first);
                  },
                ),
              ),
              const SizedBox(height: 8),
              Expanded(
                child: provider.loading && provider.users.isEmpty
                    ? const LoadingView()
                    : RefreshIndicator(
                        onRefresh: provider.refresh,
                        child: ListView(
                          physics: const AlwaysScrollableScrollPhysics(),
                          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                          children: [
                            if (provider.error case final error?) ...[
                              ErrorBanner(message: error),
                              Align(
                                alignment: Alignment.centerLeft,
                                child: TextButton(
                                  onPressed: provider.refresh,
                                  child: const Text('Réessayer'),
                                ),
                              ),
                            ],
                            if (!provider.loading &&
                                provider.users.isEmpty &&
                                provider.error == null)
                              const Padding(
                                padding: EdgeInsets.only(top: 48),
                                child: Center(child: Text('Aucun utilisateur trouvé')),
                              ),
                            for (var index = 0;
                                index < provider.users.length;
                                index++)
                              UserCard(
                                user: provider.users[index],
                                isCurrentUser: provider.users[index].id == currentUserId,
                                updating: provider.updatingUserIds
                                    .contains(provider.users[index].id),
                                onSuspend: () =>
                                    _changeStatus(context, provider, index),
                                onReactivate: () =>
                                    _changeStatus(context, provider, index),
                              ),
                            if (provider.users.isNotEmpty) ...[
                              const SizedBox(height: 8),
                              Text(
                                '${provider.pagination.total} utilisateur${provider.pagination.total > 1 ? 's' : ''}',
                                textAlign: TextAlign.center,
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  Expanded(
                                    child: OutlinedButton(
                                      onPressed: provider.pagination.page > 1 &&
                                              !provider.loading
                                          ? provider.previousPage
                                          : null,
                                      child: const Text('Précédent'),
                                    ),
                                  ),
                                  Expanded(
                                    child: Text(
                                      'Page ${provider.pagination.page} sur ${provider.pagination.pages}',
                                      textAlign: TextAlign.center,
                                    ),
                                  ),
                                  Expanded(
                                    child: OutlinedButton(
                                      onPressed: provider.pagination.page <
                                                  provider.pagination.pages &&
                                              !provider.loading
                                          ? provider.nextPage
                                          : null,
                                      child: const Text('Suivant'),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ],
                        ),
                      ),
              ),
            ],
          );
        },
      ),
    );
  }
}
