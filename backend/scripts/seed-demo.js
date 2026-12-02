import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../src/config/db.js";
import User from "../src/models/User.js";
import Skill from "../src/models/Skill.js";
import Exchange from "../src/models/Exchange.js";
import Conversation from "../src/models/Conversation.js";
import Message from "../src/models/Message.js";

const force = process.argv.includes("--force");
const password = process.env.DEMO_PASSWORD;
const profiles = [
  ["Ada", "Lovelace", "demo-ada@skillswap.test", "technology", "JavaScript", "Cours de JavaScript", "languages", "Anglais", "Anglais conversation"],
  ["Linus", "Torvalds", "demo-linus@skillswap.test", "languages", "Anglais", "Anglais conversation", "technology", "JavaScript", "Cours de JavaScript"],
  ["Marie", "Curie", "demo-marie@skillswap.test", "sciences", "Chimie", "Atelier de chimie", "music", "Piano", "Initiation au piano"],
  ["Clara", "Schumann", "demo-clara@skillswap.test", "music", "Piano", "Initiation au piano", "sciences", "Chimie", "Atelier de chimie"],
  ["Yasmina", "Reza", "demo-yasmina@skillswap.test", "art_design", "Illustration", "Bases de l'illustration", "cooking", "Cuisine tunisienne", "Cuisine tunisienne"],
  ["Sami", "Ben Ali", "demo-sami@skillswap.test", "cooking", "Cuisine tunisienne", "Cuisine tunisienne", "art_design", "Illustration", "Bases de l'illustration"],
  ["Nora", "Jones", "demo-nora@skillswap.test", "sports", "Yoga", "Yoga débutant", "literature", "Écriture", "Atelier d'écriture"],
  ["Omar", "Khayyam", "demo-omar@skillswap.test", "literature", "Écriture", "Atelier d'écriture", "sports", "Yoga", "Yoga débutant"]
];

if (process.env.NODE_ENV === "production" && !force) {
  console.error("Demo seed refuses to run in production without --force.");
  process.exitCode = 1;
} else if (!password || password.length < 12) {
  console.error("DEMO_PASSWORD is required and must be at least 12 characters.");
  process.exitCode = 1;
} else if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is required.");
  process.exitCode = 1;
} else {
  try {
    await connectDB();
    await Promise.all([User.init(), Skill.init(), Exchange.init(), Conversation.init(), Message.init()]);
    const existing = await User.find({ email: /^demo-/i }).select("email").lean();
    if (existing.length) {
      console.log("Demo accounts already exist; no changes were made.");
      existing.forEach((user) => console.log(user.email));
    } else {
      const hash = await bcrypt.hash(password, 12);
      const users = await User.create(profiles.map(([firstName, lastName, email]) => ({ firstName, lastName, email, password: hash, city: "Tunis", university: "Université de Tunis" })));
      const skills = [];
      for (let index = 0; index < profiles.length; index += 1) {
        const profile = profiles[index];
        const [offered, wanted] = await Skill.create([
          { userId: users[index]._id, category: profile[3], name: profile[4], title: profile[5], type: "offered", level: "intermediate" },
          { userId: users[index]._id, category: profile[6], name: profile[7], title: profile[8], type: "wanted", level: "beginner" }
        ]);
        skills.push({ offered, wanted });
      }
      const snapshot = (skill) => ({ name: skill.name, title: skill.title, category: skill.category, level: skill.level, type: skill.type });
      const [pending, completed] = await Exchange.create([
        { requesterId: users[0]._id, receiverId: users[1]._id, offeredSkill: skills[0].offered._id, targetSkill: skills[1].offered._id, offeredSnapshot: snapshot(skills[0].offered), targetSnapshot: snapshot(skills[1].offered), message: "Bonjour, échangeons nos compétences !", status: "pending" },
        { requesterId: users[2]._id, receiverId: users[3]._id, offeredSkill: skills[2].offered._id, targetSkill: skills[3].offered._id, offeredSnapshot: snapshot(skills[2].offered), targetSnapshot: snapshot(skills[3].offered), status: "completed", respondedAt: new Date(), completedAt: new Date() }
      ]);
      const conversation = await Conversation.create({ participants: [users[0]._id, users[1]._id] });
      const messages = await Message.create([{ conversationId: conversation._id, senderId: users[0]._id, content: "Bonjour Linus !" }, { conversationId: conversation._id, senderId: users[1]._id, content: "Bonjour Ada, avec plaisir." }]);
      conversation.lastMessage = { content: messages[1].content, senderId: messages[1].senderId, createdAt: messages[1].createdAt };
      await conversation.save();
      void pending; void completed;
      users.forEach((user) => console.log(user.email));
    }
    console.log("Mot de passe : DEMO_PASSWORD.");
  } catch (error) {
    console.error("Failed to seed demo:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
