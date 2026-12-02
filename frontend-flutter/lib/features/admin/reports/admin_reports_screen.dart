import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/models/admin_report.dart';
import 'package:skillswap_mobile/providers/admin_reports_provider.dart';

class AdminReportsScreen extends StatelessWidget {
  const AdminReportsScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final provider = context.watch<AdminReportsProvider>();
    return DefaultTabController(length: 3, child: Scaffold(
      appBar: AppBar(title: const Text('Signalements'), bottom: TabBar(onTap: (i) => provider.load(tab: const ['open', 'resolved', 'dismissed'][i]), tabs: const [Tab(text: 'Ouverts'), Tab(text: 'Résolus'), Tab(text: 'Rejetés')])),
      body: RefreshIndicator(onRefresh: provider.refresh, child: provider.loading && provider.reports.isEmpty ? const Center(child: CircularProgressIndicator()) : ListView.builder(padding: const EdgeInsets.all(16), itemCount: provider.reports.length, itemBuilder: (_, i) => _ReportCard(report: provider.reports[i]))),
    ));
  }
}
class _ReportCard extends StatelessWidget { const _ReportCard({required this.report}); final AdminReport report; @override Widget build(BuildContext context) => Card(margin: const EdgeInsets.only(bottom: 12), child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${report.reporter.fullName} → ${report.reported.user.fullName}', style: const TextStyle(fontWeight: FontWeight.w800)), const SizedBox(height: 8), Text(report.description.isEmpty ? 'Aucune précision.' : report.description), const SizedBox(height: 8), Text(report.status == 'open' ? 'Ouvert' : report.resolutionNote ?? 'Aucune note fournie.'), if (report.status == 'open') Wrap(spacing: 8, children: [FilledButton(onPressed: () => context.read<AdminReportsProvider>().respond(report, 'resolved', null), child: const Text('Résoudre')), OutlinedButton(onPressed: () => context.read<AdminReportsProvider>().respond(report, 'dismissed', null), child: const Text('Rejeter'))])]))); }
