import Skill from "../models/Skill.js";
import User from "../models/User.js";
import { toSkillSummary, toUserSummary } from "../utils/serializers.js";

const candidateFields = "_id userId type name nameKey title category level createdAt";
function skillKey(skill) {
  return String(skill._id ?? skill.id);
}

function userKey(skill) {
  return String(skill.userId);
}

function queryFor(type, sourceSkills, callerId) {
  const nameKeys = [...new Set(sourceSkills.map((skill) => skill.nameKey))];
  const categories = [...new Set(sourceSkills.map((skill) => skill.category))];
  const alternatives = [];

  if (nameKeys.length) alternatives.push({ nameKey: { $in: nameKeys } });
  if (categories.length) alternatives.push({ category: { $in: categories } });
  if (!alternatives.length) return [];

  return Skill.find({ userId: { $ne: callerId }, type, $or: alternatives })
    .select(candidateFields)
    .sort({ createdAt: -1 })
    .limit(2000)
    .lean();
}

function bestMatches(sourceSkills, targetSkills) {
  const selected = [];
  let score = 0;

  for (const source of sourceSkills) {
    const strong = targetSkills.find((target) => target.nameKey === source.nameKey);
    const weak = strong ? null : targetSkills.find((target) => target.category === source.category);
    const matched = strong ?? weak;
    if (!matched) continue;

    selected.push(matched);
    score += strong ? 3 : 1;
  }

  const skills = [...new Map(selected.map((skill) => [skillKey(skill), skill])).values()];
  return { skills, score };
}

function groupByUser(skills) {
  return skills.reduce((grouped, skill) => {
    const id = userKey(skill);
    const list = grouped.get(id) ?? [];
    list.push(skill);
    grouped.set(id, list);
    return grouped;
  }, new Map());
}

export async function findMatches(caller, { mutualOnly, page, limit }) {
  const callerSkills = await Skill.find({ userId: caller._id })
    .select(candidateFields)
    .sort({ createdAt: -1 })
    .lean();
  const myWanted = callerSkills.filter((skill) => skill.type === "wanted");
  const myOffered = callerSkills.filter((skill) => skill.type === "offered");

  if (!callerSkills.length) {
    return { matches: [], pagination: { page, limit, total: 0, pages: 0 } };
  }

  const [candidateOffers, candidateWants] = await Promise.all([
    queryFor("offered", myWanted, caller._id),
    queryFor("wanted", myOffered, caller._id)
  ]);
  const offersByUser = groupByUser(candidateOffers);
  const wantsByUser = groupByUser(candidateWants);
  const candidateIds = [...new Set([...offersByUser.keys(), ...wantsByUser.keys()])];
  const candidates = candidateIds.length
    ? await User.find({ _id: { $in: candidateIds }, role: "student", status: "active" }).lean()
    : [];

  const matches = candidates.map((candidate) => {
    const candidateId = String(candidate._id);
    const teaches = bestMatches(myWanted, offersByUser.get(candidateId) ?? []);
    const wants = bestMatches(wantsByUser.get(candidateId) ?? [], myOffered);
    const matchType = teaches.skills.length && wants.skills.length ? "mutual" : "one_way";
    const latestMatchedAt = Math.max(
      0,
      ...teaches.skills.map((skill) => new Date(skill.createdAt).getTime()),
      ...wants.skills.map((skill) => new Date(skill.createdAt).getTime())
    );

    return {
      user: toUserSummary(candidate),
      matchType,
      score: teaches.score + wants.score,
      canTeachYou: teaches.skills.map(toSkillSummary),
      wantsFromYou: wants.skills.map(toSkillSummary),
      latestMatchedAt
    };
  }).filter((match) => match.canTeachYou.length || match.wantsFromYou.length)
    .filter((match) => !mutualOnly || match.matchType === "mutual")
    .sort((left, right) => {
      const mutualOrder = Number(right.matchType === "mutual") - Number(left.matchType === "mutual");
      if (mutualOrder) return mutualOrder;
      if (right.score !== left.score) return right.score - left.score;
      if (right.latestMatchedAt !== left.latestMatchedAt) return right.latestMatchedAt - left.latestMatchedAt;
      return left.user.id.localeCompare(right.user.id);
    });

  const total = matches.length;
  const start = (page - 1) * limit;
  return {
    matches: matches.slice(start, start + limit).map(({ latestMatchedAt, ...match }) => match),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  };
}
