import { useEffect, useState } from "react";
import axios from "axios";

export function DummyImageSearch({ api, headers, selected, onToggle, remaining }) {
  const [term, setTerm] = useState("celular");
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  async function search(query = term) {
    if (query.trim().length < 2) return;
    setLoading(true); setStatus(""); setResults([]);
    try {
      const { data } = await axios.get(api + "/dummy-images", { params: { q: query.trim() }, headers });
      setResults(data.images || []);
      if (!data.images?.length) setStatus("DummyJSON no tiene resultados para esta búsqueda. Prueba phone, laptop o watch.");
    } catch (error) { setStatus(error.response?.status === 401 ? "Inicia sesión nuevamente como administrador." : error.response?.data?.message || "No se pudo buscar en DummyJSON."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void search("celular"); }, [api]);
  return <div className="commons-search">
    <h4>Buscar en DummyJSON</h4>
    <p>Catálogo de demostración. Prueba celular, portátil, reloj o phone.</p>
    <div className="commons-search-bar">
      <input value={term} onChange={e => setTerm(e.target.value)} placeholder="Ej. cámara digital"
        maxLength={100} aria-label="Buscar imágenes" onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void search(); } }} />
      <button type="button" disabled={loading || term.trim().length < 2} onClick={() => void search()}>{loading ? "Buscando…" : "Buscar"}</button>
    </div>
    {status && <p role="status">{status}</p>}
    <div className="commons-results">{results.map(item => {
      const active = selected.some(s => s.url === item.url);
      return <article key={item.url} className={active ? "commons-selected" : ""}>
        <img src={item.thumbnail} alt={item.title} loading="lazy" />
        <small>{item.title}</small>
        <a href={item.page} target="_blank" rel="noreferrer">Ver producto</a>
        <button type="button" disabled={!active && remaining <= 0} onClick={() => onToggle(item)}>{active ? "Quitar" : "Seleccionar"}</button>
      </article>;
    })}</div>
  </div>;
}
