import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/providers/matching_provider.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/widgets/cards/match_card.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/loading_view.dart';
import 'package:skillswap_mobile/widgets/common/user_profile_sheet.dart';
import 'package:skillswap_mobile/widgets/common/propose_exchange_sheet.dart';
import 'package:skillswap_mobile/widgets/common/messages_action.dart';

class MatchingScreen extends StatefulWidget {
  const MatchingScreen({super.key});
  @override
  State<MatchingScreen> createState() => _MatchingScreenState();
}

class _MatchingScreenState extends State<MatchingScreen> {
  final _scrollController = ScrollController();
  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_loadMoreWhenNeeded);
    WidgetsBinding.instance.addPostFrameCallback((_) => context.read<MatchingProvider>().load());
  }

  void _loadMoreWhenNeeded() {
    if (_scrollController.position.extentAfter < 300) context.read<MatchingProvider>().loadMore();
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Correspondances'), actions: const [MessagesAction()]),
        body: Consumer<MatchingProvider>(
          builder: (context, provider, _) => RefreshIndicator(
            onRefresh: provider.refresh,
            child: ListView(
              controller: _scrollController,
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(16),
              children: [
                Text('Découvrez les étudiants avec qui échanger vos compétences.', style: Theme.of(context).textTheme.bodyLarge),
                const SizedBox(height: 12),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Échanges mutuels uniquement'),
                  value: provider.mutualOnly,
                  onChanged: (value) => provider.setMutualOnly(value),
                ),
                if (provider.error != null) ...[
                  ErrorBanner(message: provider.error!, onRetry: provider.load),
                  const SizedBox(height: 16),
                ],
                if (provider.loading && provider.matches.isEmpty)
                  const SizedBox(height: 280, child: LoadingView())
                else if (provider.matches.isEmpty)
                  _EmptyMatches(onPublish: () => context.push('/app/skills/new'))
                else ...[
                  for (final match in provider.matches) ...[
                    MatchCard(
                      match: match,
                      onViewProfile: () => showUserProfileSheet(context, match.user.id),
                      proposalDisabled: context.read<AuthProvider>().user?.isAdmin ?? false,
                      onPropose: () async {
                        final exchange = await showProposeExchangeSheet(context,
                          targetUserId: match.user.id,
                          targetUserName: match.user.fullName,
                          initialTargetId: match.canTeachYou.firstOrNull?.id,
                          initialOfferedId: match.wantsFromYou.firstOrNull?.id,
                        );
                        if (exchange != null && context.mounted) showExchangeSentSnackBar(context, match.user.fullName);
                      },
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (provider.loadingMore)
                    const Padding(padding: EdgeInsets.all(16), child: Center(child: CircularProgressIndicator())),
                ],
              ],
            ),
          ),
        ),
      );
}

extension _FirstOrNull<T> on List<T> { T? get firstOrNull => isEmpty ? null : first; }

class _EmptyMatches extends StatelessWidget {
  const _EmptyMatches({required this.onPublish});
  final VoidCallback onPublish;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 72),
        child: Center(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Text('Aucune correspondance pour le moment', textAlign: TextAlign.center),
            const SizedBox(height: 8),
            const Text('Publiez ce que vous proposez et ce que vous cherchez pour trouver des correspondances.', textAlign: TextAlign.center),
            const SizedBox(height: 16),
            FilledButton(onPressed: onPublish, child: const Text('Publier une annonce')),
          ]),
        ),
      );
}
