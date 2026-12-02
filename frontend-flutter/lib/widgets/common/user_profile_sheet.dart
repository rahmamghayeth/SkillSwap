import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/network/api_exception.dart';
import 'package:skillswap_mobile/models/public_user.dart';
import 'package:skillswap_mobile/services/user_service.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/user_avatar.dart';
import 'package:skillswap_mobile/widgets/common/star_rating.dart';
import 'package:skillswap_mobile/widgets/common/report_sheet.dart';
import 'package:skillswap_mobile/services/review_service.dart';
import 'package:skillswap_mobile/models/review.dart';

Future<void> showUserProfileSheet(BuildContext context, String userId) {
  final service = context.read<UserService>();
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (_) => _UserProfileSheet(userId: userId, service: service),
  );
}

class _UserProfileSheet extends StatefulWidget {
  const _UserProfileSheet({required this.userId, required this.service});

  final String userId;
  final UserService service;

  @override
  State<_UserProfileSheet> createState() => _UserProfileSheetState();
}

class _UserProfileSheetState extends State<_UserProfileSheet> {
  Future<PublicUser>? _future;

  @override
  void initState() {
    super.initState();
    _load();
  }

  void _load() => setState(() => _future = widget.service.getUser(widget.userId));

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
        child: FutureBuilder<PublicUser>(
          future: _future,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const SizedBox(height: 240, child: Center(child: CircularProgressIndicator()));
            }
            if (snapshot.hasError) {
              final missing = snapshot.error is ApiException && (snapshot.error as ApiException).status == 404;
              return _ProfileMessage(
                message: missing ? 'Profil introuvable.' : 'Une erreur est survenue. Réessayez.',
                onRetry: missing ? null : _load,
              );
            }
            final user = snapshot.data;
            if (user == null) return const _ProfileMessage(message: 'Profil introuvable.');
            return _ProfileDetails(user: user);
          },
        ),
      ),
    );
  }
}

class _ProfileDetails extends StatelessWidget {
  const _ProfileDetails({required this.user});

  final PublicUser user;
  static const _months = [
    'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
  ];

  @override
  Widget build(BuildContext context) {
    final joined = user.createdAt == null ? null : '${_months[user.createdAt!.month - 1]} ${user.createdAt!.year}';
    final rating = user.ratingCount == 0
        ? 'Pas encore d’avis'
        : '${user.ratingAverage.toStringAsFixed(1)} / 5 (${user.ratingCount} avis)';
    return SingleChildScrollView(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              UserAvatar(initials: user.initials, profilePicture: user.profilePicture, radius: 32),
              const SizedBox(width: 16),
              Expanded(child: Text(user.fullName, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800))),
            ],
          ),
          const SizedBox(height: 20),
          if (user.city != null) _DetailLine(icon: Icons.location_on_outlined, text: user.city!),
          if (user.university != null) _DetailLine(icon: Icons.school_outlined, text: user.university!),
          const SizedBox(height: 12),
          Text(user.bio ?? 'Aucune bio.'),
          if (joined != null) ...[
            const SizedBox(height: 16),
            Text('Membre depuis $joined'),
          ],
          const SizedBox(height: 8),
          Row(children:[StarRating(value: user.ratingAverage), const SizedBox(width:8), Text(rating)]),
          const SizedBox(height: 16),
          _Reviews(userId: user.id),
          const SizedBox(height: 16),
          _MessageButton(user: user),
          if (!(context.watch<AuthProvider>().user?.isAdmin ?? true) && context.watch<AuthProvider>().user?.id != user.id) TextButton(onPressed: () => showReportSheet(context, user.id), child: const Text('Signaler')),
          const SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Fermer')),
          ),
        ],
      ),
    );
  }
}

class _Reviews extends StatefulWidget { const _Reviews({required this.userId}); final String userId; @override State<_Reviews> createState()=>_ReviewsState(); }
class _ReviewsState extends State<_Reviews> { final List<Review> _items=[]; int _page=1; int _pages=1; bool _loading=true; @override void initState(){super.initState();_load();} Future<void> _load() async {setState(()=>_loading=true);try{final r=await context.read<ReviewService>().list(widget.userId,page:_page,limit:5);if(mounted)setState((){_items.addAll(r.$1);_pages=r.$3.pages;});}finally{if(mounted)setState(()=>_loading=false);}}@override Widget build(BuildContext c)=>Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text('Avis',style:Theme.of(c).textTheme.titleMedium),if(_loading&&_items.isEmpty)const Padding(padding:EdgeInsets.all(8),child:CircularProgressIndicator()),if(!_loading&&_items.isEmpty)const Padding(padding:EdgeInsets.only(top:8),child:Text("Pas encore d'avis.")),..._items.map((r)=>ListTile(contentPadding:EdgeInsets.zero,leading:UserAvatar(initials:r.reviewer.fullName.split(' ').map((x)=>x.isEmpty?'':x[0]).join(),profilePicture:r.reviewer.profilePicture),title:Text(r.reviewer.fullName),subtitle:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[StarRating(value:r.rating),if(r.comment.isNotEmpty)Text(r.comment),if(r.createdAt!=null)Text('${r.createdAt!.day.toString().padLeft(2,'0')}/${r.createdAt!.month.toString().padLeft(2,'0')}/${r.createdAt!.year}',style:const TextStyle(fontSize:12))]))),if(_page<_pages)TextButton(onPressed:_loading?null:(){setState(()=>_page++);_load();},child:const Text('Voir plus'))]); }

class _MessageButton extends StatefulWidget {
  const _MessageButton({required this.user});
  final PublicUser user;

  @override
  State<_MessageButton> createState() => _MessageButtonState();
}

class _MessageButtonState extends State<_MessageButton> {
  String? _error;
  bool _starting = false;

  Future<void> _start() async {
    setState(() {
      _starting = true;
      _error = null;
    });
    final router = GoRouter.of(context);
    try {
      final conversation = await context.read<ConversationsProvider>().startConversation(widget.user.id);
      if (!mounted) return;
      Navigator.of(context).pop();
      router.push('/app/messages/${conversation.id}');
    } on ApiException catch (exception) {
      if (mounted) setState(() => _error = exception.code == 'NOT_FOUND' ? 'Cet étudiant n’est pas disponible.' : 'Impossible de démarrer la conversation.');
    } finally {
      if (mounted) setState(() => _starting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentUser = context.watch<AuthProvider>().user;
    if (currentUser == null || currentUser.isAdmin || currentUser.id == widget.user.id) return const SizedBox.shrink();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      if (_error != null) ...[ErrorBanner(message: _error!), const SizedBox(height: 12)],
      FilledButton.icon(
        onPressed: _starting ? null : _start,
        icon: _starting ? const SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.forum_outlined),
        label: const Text('Envoyer un message'),
      ),
    ]);
  }
}

class _DetailLine extends StatelessWidget {
  const _DetailLine({required this.icon, required this.text});
  final IconData icon;
  final String text;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Row(children: [Icon(icon, size: 18), const SizedBox(width: 8), Expanded(child: Text(text))]),
      );
}

class _ProfileMessage extends StatelessWidget {
  const _ProfileMessage({required this.message, this.onRetry});
  final String message;
  final VoidCallback? onRetry;
  @override
  Widget build(BuildContext context) => SizedBox(
        height: 240,
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(message),
              if (onRetry != null) TextButton(onPressed: onRetry, child: const Text('Réessayer')),
            ],
          ),
        ),
      );
}
