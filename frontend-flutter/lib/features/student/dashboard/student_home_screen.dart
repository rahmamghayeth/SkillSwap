import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/widgets/common/messages_action.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/providers/student_dashboard_provider.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/user_avatar.dart';

class StudentHomeScreen extends StatelessWidget {
  const StudentHomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    return Scaffold(
      appBar: AppBar(
        title: const Text('SkillSwap'),
        actions: [
          const MessagesAction(),
          IconButton(
            tooltip: 'Déconnexion',
            onPressed: () {
              context.read<AuthProvider>().logout();
            },
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      body: RefreshIndicator(onRefresh: () => context.read<StudentDashboardProvider>().refresh(), child: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          Text(
            'Bienvenue, ${user?.firstName ?? ''}',
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
          ),
          const SizedBox(height: 24),
          _DashboardData(),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _ProfileLine(label: 'Nom', value: user?.fullName ?? '—'),
                  _ProfileLine(label: 'E-mail', value: user?.email ?? '—'),
                  _ProfileLine(label: 'Ville', value: user?.city ?? '—'),
                  _ProfileLine(
                    label: 'Université',
                    value: user?.university ?? '—',
                    isLast: true,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          _ActionCard(
            icon: Icons.post_add_rounded,
            title: 'Publier une annonce',
            subtitle: 'Partagez une compétence ou une recherche.',
            onTap: () => context.push('/app/skills/new'),
          ),
          const SizedBox(height: 12),
          _ActionCard(
            icon: Icons.search_rounded,
            title: 'Découvrir les annonces',
            subtitle: 'Trouvez des compétences proposées par la communauté.',
            onTap: () => context.go('/app/discover'),
          ),
          const SizedBox(height: 12),
          _ActionCard(
            icon: Icons.handshake_outlined,
            title: 'Mes correspondances',
            subtitle: 'Découvrez les compétences que vous pouvez échanger.',
            onTap: () => context.go('/app/matching'),
          ),
          const SizedBox(height: 12),
          _ActionCard(
            icon: Icons.swap_horiz_rounded,
            title: 'Mes échanges',
            subtitle: 'Suivez vos demandes et vos échanges en cours.',
            onTap: () => context.push('/app/exchanges'),
          ),
          const SizedBox(height: 12),
          _ActionCard(
            icon: Icons.forum_outlined,
            title: 'Mes messages',
            subtitle: 'Échangez avec les autres étudiants.',
            onTap: () => context.push('/app/messages'),
          ),
          const SizedBox(height: 12),
          _ActionCard(
            icon: Icons.person_outline_rounded,
            title: 'Mon profil',
            subtitle: 'Complétez vos informations visibles.',
            onTap: () => context.go('/app/profile'),
          ),
        ],
      )),
    );
  }
}

class _DashboardData extends StatelessWidget { @override Widget build(BuildContext context) { final state=context.watch<StudentDashboardProvider>(); if(state.loading&&state.data==null)return const Center(child:Padding(padding:EdgeInsets.all(24),child:CircularProgressIndicator())); if(state.error!=null)return ErrorBanner(message:state.error!,onRetry:state.load); final data=state.data;if(data==null)return const SizedBox.shrink(); final stats=[('Mes annonces',data.activeSkills),('Conversations',data.conversations),('Messages non lus',data.unreadMessages),('Échanges terminés',data.completedExchanges),('Demandes en attente',data.pendingReceived)];return Column(crossAxisAlignment:CrossAxisAlignment.start,children:[GridView.count(crossAxisCount:2,shrinkWrap:true,physics:const NeverScrollableScrollPhysics(),childAspectRatio:1.7,crossAxisSpacing:10,mainAxisSpacing:10,children:stats.map((s)=>Container(decoration:BoxDecoration(color:AppColors.surface,border:const Border(top:BorderSide(color:AppColors.brandMid,width:4)),borderRadius:BorderRadius.circular(12)),padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(s.$1,style:const TextStyle(color:AppColors.inkSoft,fontSize:12)),Text('${s.$2}',style:const TextStyle(fontSize:26,fontWeight:FontWeight.w800,color:AppColors.ink))]))).toList()),const SizedBox(height:16),Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text('Demandes récentes',style:Theme.of(context).textTheme.titleMedium),if(data.recentRequests.isEmpty)const Padding(padding:EdgeInsets.only(top:8),child:Text('Aucune demande récente.')), ...data.recentRequests.map((e){final other=e.isRequester?e.receiver:e.requester;return ListTile(contentPadding:EdgeInsets.zero,leading:UserAvatar(initials:other.fullName.split(' ').map((x)=>x.isEmpty?'':x[0]).join(),profilePicture:other.profilePicture),title:Text(other.fullName),subtitle:Text('${e.offeredSkill.title} → ${e.targetSkill.title}'),onTap:()=>context.push('/app/exchanges'));})])))]);}}

class _ActionCard extends StatelessWidget {
  const _ActionCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        leading: Icon(icon),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_right_rounded),
        onTap: onTap,
      ),
    );
  }
}

class _ProfileLine extends StatelessWidget {
  const _ProfileLine({
    required this.label,
    required this.value,
    this.isLast = false,
  });

  final String label;
  final String value;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: isLast ? 0 : 12),
      child: RichText(
        text: TextSpan(
          style: DefaultTextStyle.of(context).style,
          children: [
            TextSpan(
              text: '$label : ',
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            TextSpan(text: value),
          ],
        ),
      ),
    );
  }
}
