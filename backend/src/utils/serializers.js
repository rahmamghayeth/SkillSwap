function userId(user) {
  return String(user._id ?? user.id);
}

function valueId(value) {
  return String(value?._id ?? value?.id ?? value);
}

export function toUser(user) {
  return {
    id: userId(user),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    status: user.status,
    profilePicture: user.profilePicture,
    bio: user.bio,
    university: user.university,
    city: user.city,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export function toAdminUser(user) {
  return {
    ...toUser(user),
    suspendedAt: user.suspendedAt,
    suspensionReason: user.suspensionReason
  };
}

export function toUserSummary(user) {
  return {
    id: userId(user),
    firstName: user.firstName,
    lastName: user.lastName,
    profilePicture: user.profilePicture,
    university: user.university,
    city: user.city
  };
}

export function toSkillSummary(skill) {
  return {
    id: valueId(skill),
    name: skill.name,
    title: skill.title,
    category: skill.category,
    level: skill.level
  };
}

export function toPublicUser(user, { average = 0, count = 0 } = {}) {
  return {
    id: userId(user),
    firstName: user.firstName,
    lastName: user.lastName,
    profilePicture: user.profilePicture,
    bio: user.bio,
    university: user.university,
    city: user.city,
    createdAt: user.createdAt,
    rating: { average, count }
  };
}

export function toSkill(skill, owner) {
  const serialized = {
    id: valueId(skill),
    userId: valueId(skill.userId),
    name: skill.name,
    title: skill.title,
    description: skill.description,
    category: skill.category,
    type: skill.type,
    level: skill.level,
    exchangeInReturn: skill.exchangeInReturn,
    availability: {
      days: skill.availability?.days ?? [],
      timeSlot: skill.availability?.timeSlot ?? "flexible"
    },
    createdAt: skill.createdAt,
    updatedAt: skill.updatedAt
  };

  if (owner) serialized.owner = toUserSummary(owner);
  return serialized;
}

function toExchangeSkill(id, snapshot) {
  return {
    id: valueId(id),
    name: snapshot.name,
    title: snapshot.title,
    category: snapshot.category,
    level: snapshot.level,
    type: snapshot.type
  };
}

export function toExchange(exchange, viewerId) {
  return {
    id: valueId(exchange),
    requester: toUserSummary(exchange.requesterId),
    receiver: toUserSummary(exchange.receiverId),
    offeredSkill: toExchangeSkill(exchange.offeredSkill, exchange.offeredSnapshot),
    targetSkill: toExchangeSkill(exchange.targetSkill, exchange.targetSnapshot),
    message: exchange.message,
    status: exchange.status,
    myRole: valueId(exchange.requesterId) === String(viewerId) ? "requester" : "receiver",
    createdAt: exchange.createdAt,
    updatedAt: exchange.updatedAt,
    respondedAt: exchange.respondedAt,
    completedAt: exchange.completedAt
  };
}

export function toReport(report) {
  return {
    id: valueId(report),
    reporter: toUserSummary(report.reporterId),
    reported: {
      ...toUserSummary(report.reportedUserId),
      status: report.reportedUserId?.status
    },
    reason: report.reason,
    description: report.description,
    status: report.status,
    resolutionNote: report.resolutionNote,
    resolvedBy: report.resolvedBy ? toUserSummary(report.resolvedBy) : null,
    resolvedAt: report.resolvedAt,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt
  };
}

export function toMessage(message) {
  return {
    id: valueId(message),
    conversationId: valueId(message.conversationId),
    senderId: valueId(message.senderId),
    content: message.content,
    createdAt: message.createdAt,
    readAt: message.readAt
  };
}

export function toConversation(conversation, otherUser, unreadCount) {
  return {
    id: valueId(conversation),
    otherUser: toUserSummary(otherUser),
    lastMessage: conversation.lastMessage ? {
      content: conversation.lastMessage.content,
      senderId: valueId(conversation.lastMessage.senderId),
      createdAt: conversation.lastMessage.createdAt
    } : null,
    unreadCount,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt
  };
}
