import { findMatches } from "../services/matching.service.js";

export async function listMatches(req, res) {
  res.json(await findMatches(req.user, req.validated.query));
}
