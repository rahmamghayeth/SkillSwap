class ReadEvent {
  const ReadEvent({required this.conversationId, required this.readerId, required this.readAt});

  final String conversationId;
  final String readerId;
  final DateTime readAt;

  factory ReadEvent.fromJson(Map<dynamic, dynamic> json) => ReadEvent(
        conversationId: json['conversationId']?.toString() ?? '',
        readerId: json['readerId']?.toString() ?? '',
        readAt: DateTime.tryParse(json['readAt']?.toString() ?? '') ?? DateTime.fromMillisecondsSinceEpoch(0),
      );
}
