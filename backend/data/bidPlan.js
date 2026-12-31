const { formatCOP } = require("./auctionsStore");

function makePlan(input) {
  const articlePrice = Number(input.articlePrice);
  const minPercent = Number(input.minPercent ?? 0.2);
  const maxPercent = Number(input.maxPercent ?? 1);
  const minCost = Number(input.minCost ?? Math.round(articlePrice * minPercent / 100));
  const maxCost = Number(input.maxCost ?? Math.round(articlePrice * maxPercent / 100));
  if (!Number.isSafeInteger(articlePrice) || articlePrice < 1 ||
      !Number.isFinite(minPercent) || !Number.isFinite(maxPercent) ||
      minPercent <= 0 || maxPercent < minPercent || maxPercent > 100 ||
      !Number.isSafeInteger(minCost) || !Number.isSafeInteger(maxCost) ||
      minCost < 1 || maxCost < minCost || (Math.ceil(articlePrice / minCost) === 1 && maxCost !== minCost)) {
    throw new Error("Revisa el precio, los porcentajes y los límites de costo.");
  }
  return { articlePrice, minPercent, maxPercent, minCost, maxCost,
    totalBids: Math.ceil(articlePrice / minCost) };
}

function bidCost(plan, position) {
  const fraction = plan.totalBids <= 1 ? 0 :
    Math.min(1, Math.max(0, position / (plan.totalBids - 1)));
  return Math.round(plan.minCost + (plan.maxCost - plan.minCost) * fraction);
}

const MAX_PURCHASE_QUANTITY = 1000;
function quoteBids(plan, position, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_PURCHASE_QUANTITY ||
      position + quantity > plan.totalBids) return null;
  const costs = Array.from({ length: quantity }, (_, i) => bidCost(plan, position + i));
  const total = costs.reduce((sum, cost) => sum + cost, 0);
  if (!Number.isSafeInteger(total)) return null;
  return { quantity, costs, total };
}

// Recover the last (highest) unit price of an older batch from its total.
function highestFromTotal(plan, quantity, total) {
  let low = 0, high = plan.totalBids - quantity;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const quote = quoteBids(plan, middle, quantity);
    if (!quote) return null;
    if (quote.total === Number(total)) return quote.costs[quantity - 1];
    if (quote.total < Number(total)) low = middle + 1;
    else high = middle - 1;
  }
  return null;
}

function withPlan(auction) {
  if (auction.plan) return auction;
  const articlePrice = Number(String(auction.initialPrice || auction.price || "").replace(/\D/g, "")) || auction.numericPrice;
  return { ...auction, plan: makePlan({ articlePrice }), soldBids: 0, reservedBids: 0, status: "open" };
}

function publicAuction(auction, reservedBids = 0) {
  const a = withPlan(auction);
  const soldBids = a.soldBids || 0;
  const { lastBidderId, ...visible } = a;
  return { ...visible, reservedBids, remainingBids: Math.max(0, a.plan.totalBids - soldBids),
    availableBids: Math.max(0, a.plan.totalBids - soldBids - reservedBids),
    nextBidCost: soldBids + reservedBids < a.plan.totalBids ? bidCost(a.plan, soldBids + reservedBids) : null };
}

function newAuction(input) {
  const images = Array.isArray(input.images) ? input.images : [];
  if (images.length > 5 || images.some(url => typeof url !== "string" || !/^(\/[^\s?#]+|https?:\/\/\S+)$/.test(url)))
    throw new Error("Indica hasta cinco imágenes válidas.");
  const title = String(input.title || "").trim();
  const category = String(input.category || "").trim();
  if (!title || title.length > 255 || !category || category.length > 100)
    throw new Error("Indica un título y una categoría válidos.");
  const plan = makePlan(input);
  const price = formatCOP(plan.articlePrice);
  return { title, name: title, category, description: String(input.description || "").trim(),
    images, imageCredits: Array.isArray(input.imageCredits) ? input.imageCredits.slice(0, 5).filter(c => c && images.includes(c.url)).map(c => ({
      url: c.url, page: String(c.page || "").slice(0, 1000), author: String(c.author || "").slice(0, 500),
      license: String(c.license || "").slice(0, 80), licenseUrl: String(c.licenseUrl || "").slice(0, 1000)
    })) : [], image: images[0] || String(input.image || "").trim() || undefined, price, currentPrice: price,
    initialPrice: price, numericPrice: plan.articlePrice, plan, soldBids: 0, bids: 0, status: "open" };
}
module.exports = { makePlan, bidCost, quoteBids, highestFromTotal, MAX_PURCHASE_QUANTITY, withPlan, publicAuction, newAuction };
