import 'package:skillswap_mobile/models/skill.dart';

class LastMessage {
  const LastMessage({required this.content, required this.senderId, required this.createdAt});

  final String content;
  final String senderId;
  final DateTime createdAt;

  factory LastMessage.fromJson(Map<dynamic, dynamic> json) => LastMessage(
        content: json['content']?.toString() ?? '',
        senderId: json['senderId']?.toString() ?? '',
        createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? '') ?? DateTime.fromMillisecondsSinceEpoch(0),
      );
}

class Conversation {
  const Conversation({
    required this.id,
    required this.otherUser,
    required this.unreadCount,
    required this.createdAt,
    required this.updatedAt,
    this.lastMessage,
  });

  final String id;
  final SkillOwner otherUser;
  final LastMessage? lastMessage;
  final int unreadCount;
  final DateTime createdAt;
  final DateTime updatedAt;

  factory Conversation.fromJson(Map<dynamic, dynamic> json) {
    final rawOtherUser = json['otherUser'];
    final rawLastMessage = json['lastMessage'];
    return Conversation(
      id: json['id']?.toString() ?? '',
      otherUser: rawOtherUser is Map ? SkillOwner.fromJson(rawOtherUser) : const SkillOwner(id: '', firstName: '', lastName: ''),
      lastMessage: rawLastMessage is Map ? LastMessage.fromJson(rawLastMessage) : null,
      unreadCount: _number(json['unreadCount']),
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? '') ?? DateTime.fromMillisecondsSinceEpoch(0),
      updatedAt: DateTime.tryParse(json['updatedAt']?.toString() ?? '') ?? DateTime.fromMillisecondsSinceEpoch(0),
    );
  }

  Conversation copyWith({LastMessage? lastMessage, int? unreadCount, DateTime? updatedAt}) => Conversation(
        id: id,
        otherUser: otherUser,
        lastMessage: lastMessage ?? this.lastMessage,
        unreadCount: unreadCount ?? this.unreadCount,
        createdAt: createdAt,
        updatedAt: updatedAt ?? this.updatedAt,
      );

  static int _number(dynamic value) => value is num ? value.toInt() : int.tryParse(value?.toString() ?? '') ?? 0;
}
