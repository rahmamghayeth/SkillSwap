import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/providers/admin_dashboard_provider.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';

class AdminHomeScreen extends StatelessWidget {
  const AdminHomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('SkillSwap'),
        actions: [
          IconButton(
            tooltip: 'Déconnexion',
            onPressed: () {
              context.read<AuthProvider>().logout();
            },
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      body: RefreshIndicator(onRefresh:()=>context.read<AdminDashboardProvider>().refresh(),child: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          _AdminData(),
          const SizedBox(height: 12),
          Card(
            child: ListTile(
              leading: const Icon(Icons.people_outline_rounded),
              title: const Text('Utilisateurs'),
              subtitle: const Text('Gérer les comptes étudiants'),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => context.go('/admin/users'),
            ),
          ),
          const SizedBox(height:12),Card(child:ListTile(leading:const Icon(Icons.report_outlined),title:const Text('Signalements'),trailing:const Icon(Icons.chevron_right_rounded),onTap:()=>context.go('/admin/reports'))),
          const SizedBox(height:12),Card(child:ListTile(leading:const Icon(Icons.swap_horiz_rounded),title:const Text('Échanges'),trailing:const Icon(Icons.chevron_right_rounded),onTap:()=>context.go('/admin/exchanges'))),
        ],
      )),
    );
  }
}
class _AdminData extends StatelessWidget{@override Widget build(BuildContext context){final p=context.watch<AdminDashboardProvider>();if(p.loading&&p.data==null)return const Center(child:Padding(padding:EdgeInsets.all(24),child:CircularProgressIndicator()));if(p.error!=null)return ErrorBanner(message:p.error!,onRetry:p.load);final d=p.data;if(d==null)return const SizedBox.shrink();Widget group(String title,List<(String,int)> rows)=>Card(child:Padding(padding:const EdgeInsets.all(16),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(title,style:Theme.of(context).textTheme.titleMedium),...rows.map((r)=>Padding(padding:const EdgeInsets.only(top:6),child:Row(mainAxisAlignment:MainAxisAlignment.spaceBetween,children:[Text(r.$1),Text('${r.$2}',style:const TextStyle(fontWeight:FontWeight.w800))])))])));return Column(children:[group('Utilisateurs',[('Total',d.users.total),('Étudiants',d.users.students),('Suspendus',d.users.suspended),('Nouveaux sur 7 jours',d.users.newLast7Days)]),const SizedBox(height:12),group('Annonces',[('Total',d.skills.total),('Proposées',d.skills.offered),('Recherchées',d.skills.wanted)]),const SizedBox(height:12),group('Échanges',[('Total',d.exchanges.total),('En attente',d.exchanges.pending),('Acceptées',d.exchanges.accepted),('Refusées',d.exchanges.rejected),('Annulées',d.exchanges.cancelled),('Terminées',d.exchanges.completed)]),const SizedBox(height:12),group('Signalements ouverts',[('À traiter',d.openReports)]),const SizedBox(height:12),group('Avis',[('Total',d.reviews)])]);}}
