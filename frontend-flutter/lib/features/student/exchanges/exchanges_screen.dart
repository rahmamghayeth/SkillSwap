import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/constants/skill_options.dart';
import 'package:skillswap_mobile/providers/exchanges_provider.dart';
import 'package:skillswap_mobile/widgets/cards/exchange_card.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/loading_view.dart';

class ExchangesScreen extends StatefulWidget {
  const ExchangesScreen({super.key});
  @override
  State<ExchangesScreen> createState() => _ExchangesScreenState();
}

class _ExchangesScreenState extends State<ExchangesScreen> with SingleTickerProviderStateMixin {
  final _scrollController = ScrollController();
  late final TabController _tabs;
  @override
  void initState() {
    super.initState();
    final provider = context.read<ExchangesProvider>();
    _tabs = TabController(length: 2, vsync: this, initialIndex: provider.direction == 'sent' ? 1 : 0);
    _tabs.addListener(() { if (!_tabs.indexIsChanging) context.read<ExchangesProvider>().setDirection(_tabs.index == 0 ? 'received' : 'sent'); });
    _scrollController.addListener(() { if (_scrollController.position.extentAfter < 300) context.read<ExchangesProvider>().loadMore(); });
    WidgetsBinding.instance.addPostFrameCallback((_) => provider.load());
  }
  @override
  void dispose() { _tabs.dispose(); _scrollController.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Mes échanges'), bottom: TabBar(controller: _tabs, tabs: const [Tab(text: 'Reçues'), Tab(text: 'Envoyées')])),
    body: Consumer<ExchangesProvider>(builder: (context, provider, _) => RefreshIndicator(
      onRefresh: provider.refresh,
      child: ListView(controller: _scrollController, physics: const AlwaysScrollableScrollPhysics(), padding: const EdgeInsets.all(16), children: [
        Wrap(spacing: 8, runSpacing: 8, children: [
          ChoiceChip(label: const Text('Tous'), selected: provider.statusFilter == null, onSelected: (_) => provider.setStatus(null)),
          for (final status in SkillOptions.exchangeStatuses.entries) ChoiceChip(label: Text(status.value), selected: provider.statusFilter == status.key, onSelected: (_) => provider.setStatus(status.key)),
        ]),
        const SizedBox(height: 16),
        if (provider.error != null) ...[ErrorBanner(message: provider.error!, onRetry: provider.load), const SizedBox(height: 16)],
        if (provider.loading && provider.exchanges.isEmpty) const SizedBox(height: 280, child: LoadingView())
        else if (provider.exchanges.isEmpty) _EmptyExchanges(direction: provider.direction)
        else ...[
          for (final exchange in provider.exchanges) ...[ExchangeCard(exchange: exchange, onRespond: (status) => provider.respond(exchange, status), onComplete: () => provider.complete(exchange)), const SizedBox(height: 12)],
          if (provider.loadingMore) const Padding(padding: EdgeInsets.all(16), child: Center(child: CircularProgressIndicator())),
        ],
      ]),
    )),
  );
}

class _EmptyExchanges extends StatelessWidget {
  const _EmptyExchanges({required this.direction});
  final String direction;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.symmetric(vertical: 72), child: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
    Text(direction == 'received' ? 'Aucune demande reçue pour le moment.' : 'Vous n’avez envoyé aucune demande.', textAlign: TextAlign.center),
    if (direction == 'sent') ...[const SizedBox(height: 16), FilledButton(onPressed: () => context.go('/app/discover'), child: const Text('Découvrir les annonces'))],
  ])));
}
