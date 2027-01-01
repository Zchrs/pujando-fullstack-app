import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { QRCodeSVG } from "qrcode.react";
import { confirmAdminAction } from "../../../utils/confirmAdminAction";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const headers = () => ({ "x-token": localStorage.getItem("tokenAdmin") || sessionStorage.getItem("tokenAdmin") });

const CRYPTO_COINS = ["USDT", "USDC", "BTC", "LTC", "ETH", "BNB"];
const COIN_NETWORKS = {
  USDT: ["TRX", "BEP20", "Polygon", "Optimism", "ERC20"],
  USDC: ["SOL", "TRX", "BEP20", "Polygon", "Optimism", "ERC20"],
  BTC: ["Bitcoin", "SegWit", "Lightning", "BEP20"],
  LTC: ["Litecoin", "BEP20"],
  ETH: ["Ethereum", "ERC20", "BEP20"],
  BNB: ["BEP20", "OPBNB", "ETH"],
};

function CryptoWalletsSettings() {
  const [wallets, setWallets] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadWallets = useCallback(async () => {
    try {
      const { data } = await axios.get(API + "/admin/workspace/crypto-wallets", { headers: headers() });
      const next = {};
      for (const item of data.wallets || []) {
        next[`${item.coin}:${item.network}`] = item.address || "";
      }
      setWallets(next);
      setLoaded(true);
    } catch {
      setError("No se pudieron cargar las wallets cripto.");
    }
  }, []);

  useEffect(() => { void loadWallets(); }, [loadWallets]);

  async function saveWallets(e) {
    e.preventDefault();
    const confirmed = await confirmAdminAction({
      title: "¿Guardar las wallets cripto?",
      text: "Las direcciones configuradas quedarán disponibles para los pagos de pujas en sus monedas y redes correspondientes.",
      confirmText: "Guardar wallets",
    });
    if (!confirmed) return;
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const payload = [];
      for (const coin of CRYPTO_COINS) {
        for (const network of COIN_NETWORKS[coin]) {
          payload.push({
            coin,
            network,
            address: (wallets[`${coin}:${network}`] || "").trim(),
          });
        }
      }
      await axios.put(API + "/admin/workspace/crypto-wallets", { wallets: payload }, { headers: headers() });
      setMessage("Wallets de destino guardadas.");
      await loadWallets();
    } catch (err) {
      setError(err.response?.data?.message || "No se pudieron guardar las wallets.");
    } finally {
      setBusy(false);
    }
  }

  const configuredCount = Object.values(wallets).filter(v => String(v || "").trim()).length;

  return <section className="ap-card ap-crypto-settings">
    <div className="ap-card-head">
      <div>
        <h2>Wallets de pago Cripto</h2>
        <p>Configura las direcciones de destino para USDT, USDC, BTC, LTC, ETH y BNB según sus redes disponibles.</p>
      </div>
      <span className={"ap-status" + (configuredCount > 0 ? "" : " closed")}>
        {configuredCount > 0 ? `${configuredCount} activas` : "Sin configurar"}
      </span>
    </div>
    <form onSubmit={saveWallets}>
      <div className="ap-crypto-settings-grid">
        {CRYPTO_COINS.map(coin => {
          const nets = COIN_NETWORKS[coin];
          const activeNets = nets.filter(net => (wallets[`${coin}:${net}`] || "").trim()).length;
          return (
            <div key={coin} className="ap-crypto-settings-card">
              <div className="ap-crypto-settings-card-head">
                <strong>{coin}</strong>
                <span>{activeNets}/{nets.length} redes</span>
              </div>
              {nets.map(network => {
                const k = `${coin}:${network}`;
                const address = (wallets[k] || "").trim();
                return (
                  <label key={k} className="ap-crypto-settings-field">
                    <span>Red {network}</span>
                    <input
                      maxLength={255}
                      value={wallets[k] || ""}
                      onChange={e => setWallets(prev => ({ ...prev, [k]: e.target.value }))}
                      placeholder={`Wallet ${coin} (${network})`}
                    />
                    {address && <span className="ap-crypto-wallet-qr" aria-label={`QR de wallet ${coin} en ${network}`}>
                      <QRCodeSVG value={address} size={112} level="M" includeMargin />
                      <small>QR de {coin} · {network}</small>
                    </span>}
                  </label>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="ap-crypto-settings-actions">
        <button className="ap-action" disabled={busy || !loaded}>
          {busy ? "Guardando…" : "Guardar wallets cripto"}
        </button>
      </div>
    </form>
    {message && <p role="status" className="ap-success">{message}</p>}
    {error && <p role="alert" className="ap-error">{error} {!loaded && <button type="button" onClick={loadWallets}>Reintentar</button>}</p>}
  </section>;
}

export function Settings() {
  const [key, setKey] = useState("");
  const [payment, setPayment] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const input = useRef(null);
  const load = useCallback(async () => {
    try {
      const { data } = await axios.get(API + "/admin/workspace/payment-details", { headers: headers() });
      setPayment(data.payment); setKey(data.payment?.key || ""); setLoaded(true);
    } catch { setError("No se pudo cargar la configuración de pagos."); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function choose(e) {
    setError(""); setMessage("");
    const selected = e.target.files?.[0] || null;
    if (selected && (selected.size > 2 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(selected.type))) {
      setError("Selecciona una imagen PNG, JPEG o WebP de máximo 2 MB.");
      e.target.value = ""; setFile(null); return;
    }
    setFile(selected);
  }
  async function save(e) {
    e.preventDefault(); setError(""); setMessage("");
    if (!key.trim() || (!payment?.hasQr && !file)) {
      setError("Ingresa la llave y sube el QR de pago."); return;
    }
    const confirmed = await confirmAdminAction({
      title: "¿Guardar la configuración Bre-B?",
      text: "La llave y el código QR actualizados se mostrarán a los clientes al pagar sus pujas.",
      confirmText: "Guardar configuración",
    });
    if (!confirmed) return;
    const form = new FormData();
    form.append("key", key.trim());
    if (file) form.append("qr", file);
    setBusy(true);
    try {
      await axios.put(API + "/admin/workspace/payment-details", form, { headers: headers() });
      setFile(null); if (input.current) input.current.value = "";
      setMessage("Configuración de pagos guardada.");
      await load();
    } catch (err) { setError(err.response?.data?.message || "No se pudo guardar la configuración."); }
    finally { setBusy(false); }
  }
  const image = preview || (payment?.hasQr ? API + "/payment-details/qr?v=" + encodeURIComponent(payment.updatedAt) : "");
  return <>
  <section className="ap-card ap-payment-settings">
    <div className="ap-card-head"><div><h2>Pagos Bre-B</h2><p>Estos datos se mostrarán al cliente al comprar una puja.</p></div>
      <span className={"ap-status" + (payment ? "" : " closed")}>{payment ? "Configurado" : "Sin configurar"}</span></div>
    <form onSubmit={save}>
      <div className="ap-payment-settings-fields">
        <label>Llave Bre-B<input required maxLength={150} value={key} onChange={e => setKey(e.target.value)} placeholder="Ingresa la llave de cobro" /></label>
        <label>Imagen QR<input ref={input} type="file" accept="image/png,image/jpeg,image/webp" onChange={choose} />
          <small>PNG, JPEG o WebP. Máximo 2 MB.</small></label>
        <button className="ap-action" disabled={busy || !loaded}>{busy ? "Guardando…" : "Guardar configuración"}</button>
      </div>
      <div className="ap-qr-preview"><strong>Vista previa del QR</strong>
        {image ? <img src={image} alt="Vista previa del QR Bre-B" /> : <p>Aún no hay un QR cargado.</p>}</div>
    </form>
    {message && <p role="status" className="ap-success">{message}</p>}
    {error && <p role="alert" className="ap-error">{error} {!loaded && <button onClick={load}>Reintentar</button>}</p>}
  </section>
  <CryptoWalletsSettings />
  </>;
}
