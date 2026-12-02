import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/models/conversation.dart';
import 'package:skillswap_mobile/providers/auth_provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/user_avatar.dart';

class ConversationsScreen extends StatefulWidget {
  const ConversationsScreen({super.key});

  @override
  State<ConversationsScreen> createState() => _ConversationsScreenState();
}

class _ConversationsScreenState extends State<ConversationsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => context.read<ConversationsProvider>().refresh());
  }

  @override
  Widget build(BuildContext context) {
    final currentUserId = context.watch<AuthProvider>().user?.id ?? '';
    return Scaffold(
      appBar: AppBar(title: const Text('Messages')),
      body: Consumer<ConversationsProvider>(
        builder: (context, provider, child) => RefreshIndicator(
          onRefresh: provider.refresh,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            children: [
              if (provider.error != null) Padding(padding: const EdgeInsets.fromLTRB(16, 16, 16, 0), child: ErrorBanner(message: provider.error!, onRetry: provider.refresh)),
              if (provider.loading && provider.conversations.isEmpty) const Padding(padding: EdgeInsets.only(top: 96), child: Center(child: CircularProgressIndicator()))
              else if (provider.conversations.isEmpty) const Padding(padding: EdgeInsets.all(32), child: _EmptyConversations())
              else
                for (final conversation in provider.conversations)
                  _ConversationTile(conversation: conversation, currentUserId: currentUserId),
            ],
          ),
        ),
      ),
    );
  }
}

class _ConversationTile extends StatelessWidget {
  const _ConversationTile({required this.conversation, required this.currentUserId});

  final Conversation conversation;
  final String currentUserId;

  @override
  Widget build(BuildContext context) {
    final lastMessage = conversation.lastMessage;
    final isMine = lastMessage?.senderId == currentUserId;
    final initials = '${conversation.otherUser.firstName.isNotEmpty ? conversation.otherUser.firstName[0] : ''}${conversation.otherUser.lastName.isNotEmpty ? conversation.otherUser.lastName[0] : ''}'.toUpperCase();
    final preview = lastMessage == null ? 'Aucun message' : '${isMine ? 'Vous : ' : ''}${lastMessage.content}';
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      leading: UserAvatar(initials: initials, profilePicture: conversation.otherUser.profilePicture, radius: 24),
      title: Row(children: [Expanded(child: Text(conversation.otherUser.fullName, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700))), Text(_relativeTime(lastMessage?.createdAt ?? conversation.updatedAt), style: const TextStyle(color: AppColors.inkMuted, fontSize: 12))]),
      subtitle: Row(children: [Expanded(child: Text(preview, maxLines: 1, overflow: TextOverflow.ellipsis)), if (conversation.unreadCount > 0) _UnreadBadge(count: conversation.unreadCount)]),
      onTap: () => context.push('/app/messages/${conversation.id}'),
    );
  }
}

class _UnreadBadge extends StatelessWidget {
  const _UnreadBadge({required this.count});
  final int count;

  @override
  Widget build(BuildContext context) => Semantics(
        label: '$count messages non lus',
        child: Container(
          margin: const EdgeInsets.only(left: 8),
          constraints: const BoxConstraints(minWidth: 22, minHeight: 22),
          padding: const EdgeInsets.symmetric(horizontal: 6),
          alignment: Alignment.center,
          decoration: const BoxDecoration(color: AppColors.brand, shape: BoxShape.circle),
          child: Text('$count', style: const TextStyle(color: AppColors.ink, fontSize: 12, fontWeight: FontWeight.w800)),
        ),
      );
}

class _EmptyConversations extends StatelessWidget {
  const _EmptyConversations();
  @override
  Widget build(BuildContext context) => const Center(child: Text('Aucune conversation pour le moment. Démarrez-en une depuis un profil ou un échange.', textAlign: TextAlign.center));
}

String _relativeTime(DateTime value) {
  final now = DateTime.now();
  final difference = now.difference(value);
  if (difference.inMinutes < 1) return "À l'instant";
  if (difference.inMinutes < 60) return 'il y a ${difference.inMinutes} min';
  if (difference.inHours < 24 && _sameDay(now, value)) return 'il y a ${difference.inHours} h';
  final yesterday = now.subtract(const Duration(days: 1));
  if (_sameDay(yesterday, value)) return 'Hier';
  return '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year}';
}

bool _sameDay(DateTime first, DateTime second) => first.year == second.year && first.month == second.month && first.day == second.day;
