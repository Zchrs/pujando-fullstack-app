const { Router } = require("express");
const { validateJwtAdmin } = require("../middlewares/validate-jwt");
const router = Router();
const translations = { celular: "phone", celulares: "phone", telefono: "phone", telefonos: "phone",
  portatil: "laptop", computador: "laptop", computadora: "laptop", laptops: "laptop", 
  zapatos: "shoes", zapato: "shoes", zapatillas: "sneakers", reloj: "watch", relojes: "watch",
  bolso: "bag", bolsos: "bag", camisa: "shirt", camisetas: "shirt", auriculares: "headphones",
  audifonos: "headphones", maquillaje: "beauty", perfume: "perfume", televisores: "tv", televisor: "tv" };
function searchTerm(value) {
  const normalized = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return translations[normalized] || value;
}

router.get("/", validateJwtAdmin, async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 2 || q.length > 100) return res.status(400).json({ message: "Escribe entre 2 y 100 caracteres." });
  try {
    const params = new URLSearchParams({ q: searchTerm(q), limit: "24", select: "id,title,images,thumbnail" });
    const response = await fetch("https://dummyjson.com/products/search?" + params, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error("DummyJSON unavailable");
    const data = await response.json();
    const images = (data.products || []).flatMap(product => (product.images || [product.thumbnail]).filter(Boolean).map(url => ({
      url, thumbnail: url, title: product.title, page: "https://dummyjson.com/products/" + product.id
    })));
    res.json({ images: images.slice(0, 60) });
  } catch { res.status(502).json({ message: "No se pudo consultar DummyJSON. Intenta de nuevo." }); }
});
module.exports = router;
