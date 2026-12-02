import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/core/theme/app_colors.dart';
import 'package:skillswap_mobile/models/conversation.dart';
import 'package:skillswap_mobile/models/message.dart';
import 'package:skillswap_mobile/providers/chat_provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';
import 'package:skillswap_mobile/widgets/common/error_banner.dart';
import 'package:skillswap_mobile/widgets/common/user_avatar.dart';
import 'package:skillswap_mobile/widgets/common/user_profile_sheet.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.conversationId});
  final String conversationId;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _composerController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _composerController.addListener(_onChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) => context.read<ChatProvider>().load());
  }

  void _onChanged() => setState(() {});

  @override
  void dispose() {
    _composerController
      ..removeListener(_onChanged)
      ..dispose();
    super.dispose();
  }

  Future<void> _send(ChatProvider provider) async {
    final sent = await provider.send(_composerController.text);
    if (sent && mounted) _composerController.clear();
  }

  @override
  Widget build(BuildContext context) {
    final conversation = context.select<ConversationsProvider, Conversation?>((provider) => provider.conversations.where((item) => item.id == widget.conversationId).cast<Conversation?>().firstOrNull);
    return Scaffold(
      resizeToAvoidBottomInset: true,
      appBar: AppBar(
        titleSpacing: 0,
        title: conversation == null ? const Text('Messages') : InkWell(
          borderRadius: BorderRadius.circular(8),
          onTap: () => showUserProfileSheet(context, conversation.otherUser.id),
          child: Row(children: [UserAvatar(initials: _initials(conversation), profilePicture: conversation.otherUser.profilePicture, radius: 18), const SizedBox(width: 10), Expanded(child: Text(conversation.otherUser.fullName, overflow: TextOverflow.ellipsis))]),
        ),
      ),
      body: Consumer<ChatProvider>(
        builder: (context, provider, child) => Column(children: [
          if (!provider.isConnected) const Padding(padding: EdgeInsets.fromLTRB(12, 8, 12, 0), child: Text('Hors ligne : actualisation automatique', style: TextStyle(color: AppColors.inkMuted, fontSize: 12))),
          if (provider.error != null) Padding(padding: const EdgeInsets.fromLTRB(12, 12, 12, 0), child: ErrorBanner(message: provider.error!)),
          Expanded(child: _MessagesList(provider: provider)),
          _Composer(controller: _composerController, sending: provider.sending, onSend: () => _send(provider)),
        ]),
      ),
    );
  }
}

class _MessagesList extends StatelessWidget {
  const _MessagesList({required this.provider});
  final ChatProvider provider;

  @override
  Widget build(BuildContext context) {
    if (provider.loading && provider.messages.isEmpty) return const Center(child: CircularProgressIndicator());
    if (!provider.loading && provider.messages.isEmpty) return const Center(child: Text('Aucun message. Dites bonjour !'));
    final lastMineIndex = provider.messages.lastIndexWhere((message) => message.senderId == provider.currentUserId);
    final children = <Widget>[];
    for (var index = provider.messages.length - 1; index >= 0; index--) {
      final message = provider.messages[index];
      children.add(_MessageBubble(message: message, mine: message.senderId == provider.currentUserId, showRead: index == lastMineIndex));
      if (index == 0 || !_sameDay(message.createdAt, provider.messages[index - 1].createdAt)) children.add(_DaySeparator(value: message.createdAt));
    }
    if (provider.hasMore) children.add(Center(child: TextButton(onPressed: provider.loadingOlder ? null : provider.loadOlder, child: Text(provider.loadingOlder ? 'Chargement…' : 'Charger les messages précédents'))));
    return ListView(reverse: true, padding: const EdgeInsets.all(12), children: children);
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({required this.message, required this.mine, required this.showRead});
  final Message message;
  final bool mine;
  final bool showRead;

  @override
  Widget build(BuildContext context) => Align(
        alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
        child: Container(
          constraints: const BoxConstraints(maxWidth: 320),
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          decoration: BoxDecoration(color: mine ? AppColors.brand : AppColors.surface, borderRadius: BorderRadius.circular(16), border: mine ? null : Border.all(color: AppColors.line)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.end, mainAxisSize: MainAxisSize.min, children: [
            SelectableText(message.content, style: const TextStyle(color: AppColors.ink)),
            const SizedBox(height: 3),
            Row(mainAxisSize: MainAxisSize.min, children: [Text(_hour(message.createdAt), style: const TextStyle(color: AppColors.inkMuted, fontSize: 11)), if (mine && showRead && message.readAt != null) const Padding(padding: EdgeInsets.only(left: 8), child: Text('Lu', style: TextStyle(color: AppColors.inkMuted, fontSize: 11)))]),
          ]),
        ),
      );
}

class _DaySeparator extends StatelessWidget {
  const _DaySeparator({required this.value});
  final DateTime value;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Row(children: [const Expanded(child: Divider()), Padding(padding: const EdgeInsets.symmetric(horizontal: 8), child: Text(_dayLabel(value), style: const TextStyle(color: AppColors.inkMuted, fontSize: 12))), const Expanded(child: Divider())]));
}

class _Composer extends StatelessWidget {
  const _Composer({required this.controller, required this.sending, required this.onSend});
  final TextEditingController controller;
  final bool sending;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) {
    final count = controller.text.length;
    return SafeArea(
      top: false,
      child: Material(
        color: AppColors.surface,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(child: TextField(controller: controller, minLines: 1, maxLines: 5, maxLength: 2000, textCapitalization: TextCapitalization.sentences, decoration: InputDecoration(hintText: 'Écrivez votre message…', counterText: count >= 1800 ? '$count / 2000' : ''))),
              Semantics(label: 'Envoyer', button: true, child: IconButton(tooltip: 'Envoyer', onPressed: controller.text.trim().isEmpty || sending ? null : onSend, icon: sending ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.send_rounded))),
            ],
          ),
        ),
      ),
    );
  }
}

String _initials(Conversation conversation) => '${conversation.otherUser.firstName.isNotEmpty ? conversation.otherUser.firstName[0] : ''}${conversation.otherUser.lastName.isNotEmpty ? conversation.otherUser.lastName[0] : ''}'.toUpperCase();
String _hour(DateTime value) => '${value.hour.toString().padLeft(2, '0')}:${value.minute.toString().padLeft(2, '0')}';
String _dayLabel(DateTime value) {
  final now = DateTime.now();
  if (_sameDay(now, value)) return "Aujourd'hui";
  if (_sameDay(now.subtract(const Duration(days: 1)), value)) return 'Hier';
  return '${value.day.toString().padLeft(2, '0')}/${value.month.toString().padLeft(2, '0')}/${value.year}';
}
bool _sameDay(DateTime first, DateTime second) => first.year == second.year && first.month == second.month && first.day == second.day;

extension _FirstOrNull<T> on Iterable<T> {
  T? get firstOrNull => isEmpty ? null : first;
}
