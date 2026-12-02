import { completeExchange, createExchange, listExchanges, transitionExchange } from "../services/exchange.service.js";
import { toExchange } from "../utils/serializers.js";

export async function create(req, res) {
  const exchange = await createExchange(req.user, req.validated.body);
  res.status(201).json({ exchange: toExchange(exchange, req.user._id) });
}

export async function list(req, res) {
  const { exchanges, pagination } = await listExchanges(req.user._id, req.validated.query);
  res.json({ exchanges: exchanges.map((exchange) => toExchange(exchange, req.user._id)), pagination });
}

export async function update(req, res) {
  const exchange = await transitionExchange(req.user._id, req.validated.params.id, req.validated.body.status);
  res.json({ exchange: toExchange(exchange, req.user._id) });
}

export async function complete(req, res) {
  const exchange = await completeExchange(req.user._id, req.validated.params.id);
  res.json({ exchange: toExchange(exchange, req.user._id) });
}
