import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:skillswap_mobile/providers/conversations_provider.dart';

class MessagesAction extends StatelessWidget {
  const MessagesAction({super.key});

  @override
  Widget build(BuildContext context) {
    final unreadTotal = context.select<ConversationsProvider, int>((provider) => provider.unreadTotal);
    return Semantics(
      label: unreadTotal == 0 ? 'Messages' : '$unreadTotal messages non lus',
      button: true,
      child: IconButton(
        tooltip: 'Messages',
        onPressed: () => context.push('/app/messages'),
        icon: Badge(
          isLabelVisible: unreadTotal > 0,
          label: Text('$unreadTotal'),
          child: const Icon(Icons.forum_outlined),
        ),
      ),
    );
  }
}
