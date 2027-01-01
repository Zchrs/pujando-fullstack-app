/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import axios from "axios";
import { BaseInput } from "./BaseInput";
import { BoldCheckout } from "./BoldCheckout";
import { QRCodeSVG } from "qrcode.react";
import { useRealtimeVersion } from "../hooks/useRealtimeVersion";
import "./bidPurchase.scss";

const API = (
  import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api"
).replace(/\/$/, "");
const CRYPTO_COINS = ["USDT", "USDC", "BTC", "LTC", "ETH", "BNB"];
const COIN_NETWORKS = {
  USDT: ["TRX", "BEP20",  "Polygon", "Optimism", "ERC20"],
  USDC: ["SOL", "TRX", "BEP20",  "Polygon", "Optimism", "ERC20"],
  BTC: ["Bitcoin", "SegWit", "Lightning", "BEP20"],
  LTC: ["Litecoin", "BEP20"],
  ETH: ["Ethereum", "ERC20", "BEP20"],
  BNB: ["BEP20",  "OPBNB", "ETH"],
};
const money = (value) => "COP " + Number(value).toLocaleString("es-CO");
const formatCryptoAmount = (copAmount, coinRate, coin) => {
  if (!copAmount || !coinRate?.cop) return null;
  const amount = Number(copAmount) / Number(coinRate.cop);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const decimals = ["BTC", "ETH"].includes(coin) ? 8 : ["LTC", "BNB"].includes(coin) ? 6 : amount < 1 ? 4 : 2;
  return amount.toFixed(decimals);
};
function BrebDetails({
  payment,
  copied,
  setCopied,
  qrFailed,
  setQrFailed,
  setError,
}) {
  const brebKey = payment?.key;
  const brebQr = payment?.qr;
  const demoMode = payment?.demo;
  return (
    <div className="bp-breb">
      <strong>Pago por Bre-B</strong>
      {demoMode && (
        <p className="bp-demo-label">
          Modo de prueba · No realizar transferencias
        </p>
      )}
      {brebKey ? (
        <div className="bp-breb-key">
          <span>
            Llave Bre-B <b>{brebKey}</b>
          </span>
          <button
            type="button"
            className="bp-secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(brebKey);
                setCopied(true);
              } catch {
                setError(
                  "No se pudo copiar la llave. Puedes seleccionarla manualmente.",
                );
              }
            }}>
            {copied ? "Copiada" : "Copiar"}
          </button>
        </div>
      ) : (
        <p>La llave Bre-B aún no está configurada.</p>
      )}
      {brebQr && !qrFailed ? (
        <img
          src={brebQr}
          alt="Código QR de pago Bre-B"
          onError={() => setQrFailed(true)}
        />
      ) : (
        <p>El QR de pago aún no está disponible.</p>
      )}
    </div>
  );
}

export function BidPurchaseDialog({ item, initialReservation = null, onClose, onUpdate }) {
  const version = useRealtimeVersion();
  const [reservation, setReservation] = useState(initialReservation);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [boldConfirmed, setBoldConfirmed] = useState(false);
  const [boldRejected, setBoldRejected] = useState(false);
  const [boldPaymentStatus, setBoldPaymentStatus] = useState(null);
  const [paymentTab, setPaymentTab] = useState("default");
  const [cryptoWallets, setCryptoWallets] = useState([]);
  const [cryptoCoin, setCryptoCoin] = useState("USDT");
  const [cryptoNetwork, setCryptoNetwork] = useState("TRX");
  const [cryptoRef, setCryptoRef] = useState("");
  const [cryptoCopied, setCryptoCopied] = useState(false);
  const [cryptoAmountCopied, setCryptoAmountCopied] = useState(false);
  const [cryptoRates, setCryptoRates] = useState(null);
  const [ratesStatus, setRatesStatus] = useState("loading");
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState("");
  const [ratesRefresh, setRatesRefresh] = useState(0);
  const [copied, setCopied] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);
  const [payment, setPayment] = useState(null);
  const [provider, setProvider] = useState("loading");
  const [checkout, setCheckout] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [quantity, setQuantity] = useState(String(initialReservation?.quantity || 1));
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const token =
    localStorage.getItem("tokenUser") || sessionStorage.getItem("tokenUser");
  const [session, setSession] = useState(token ? "checking" : "guest");
  const [guest, setGuest] = useState({
    name: "",
    lastname: "",
    phone: "",
    email: "",
  });
  const [remaining, setRemaining] = useState(null);
  useEffect(() => {
    if (!token) {
      setSession("guest");
      return;
    }
    let active = true;
    axios
      .get(API + "/auctions/me/activity", { headers: { "x-token": token } })
      .then(() => {
        if (active) setSession("user");
      })
      .catch(() => {
        if (active) setSession("guest");
      });
    return () => {
      active = false;
    };
  }, [token]);
  useEffect(() => {
    if (!reservation?.expiresAt || submitted) return;
    const tick = () =>
      setRemaining(
        Math.max(
          0,
          Math.ceil(
            (new Date(reservation.expiresAt).getTime() - Date.now()) / 1000,
          ),
        ),
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [reservation, submitted]);
  const maxQuantity = Math.min(
    1000,
    item.availableBids ?? item.remainingBids ?? 0,
  );
  const selectedQuantity = Number(quantity);
  useEffect(() => {
    let active = true;
    setQuote(null);
    setQuoteError("");
    if (
      !Number.isInteger(selectedQuantity) ||
      selectedQuantity < 1 ||
      selectedQuantity > maxQuantity ||
      reservation
    )
      return;
    const timer = setTimeout(() => {
      axios
        .get(API + "/auctions/" + item.id + "/quote", {
          params: { quantity: selectedQuantity },
        })
        .then(({ data }) => {
          if (active) setQuote(data.quote);
        })
        .catch((err) => {
          if (active)
            setQuoteError(
              err.response?.data?.message || "No se pudo calcular el total.",
            );
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    item.id,
    selectedQuantity,
    maxQuantity,
    quoteAttempt,
    reservation,
    version,
  ]);
  useEffect(() => {
    let active = true;
    axios
      .get(API + "/auctions/payment-provider")
      .then(async ({ data: config }) => {
        if (!active) return;
        if (config.bold) {
          setProvider("bold");
          setPaymentStatus("ready");
          return;
        }
        setProvider("breb");
        const { data } = await axios.get(API + "/payment-details");
        if (!active) return;
        const saved = data.payment;
        if (saved?.key && saved.hasQr) {
          setPayment({
            key: saved.key,
            qr:
              API +
              "/payment-details/qr?v=" +
              encodeURIComponent(saved.updatedAt),
            demo: false,
          });
        } else if (
          import.meta.env.DEV &&
          import.meta.env.VITE_BREB_DEMO_MODE === "true"
        ) {
          setPayment({
            key: import.meta.env.VITE_BREB_PAYMENT_KEY,
            qr: import.meta.env.VITE_BREB_QR_IMAGE,
            demo: true,
          });
        }
        setPaymentStatus("ready");
      })
      .catch(() => {
        if (active) setPaymentStatus("error");
      });
    return () => {
      active = false;
    };
  }, [attempt, version]);
  useEffect(() => {
    let active = true;
    axios
      .get(API + "/payment-details/crypto-wallets")
      .then(({ data }) => {
        if (active) setCryptoWallets(data.wallets || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [version]);
  useEffect(() => {
    let active = true;
    const fetchRates = (force = false) => {
      axios
        .get(API + "/payment-details/crypto-rates", {
          params: force ? { refresh: "1" } : {},
        })
        .then(({ data }) => {
          if (!active) return;
          setCryptoRates(data.rates || null);
          setRatesUpdatedAt(data.updatedAt || "");
          setRatesStatus("ready");
        })
        .catch(() => {
          if (active && !cryptoRates) setRatesStatus("error");
        });
    };
    fetchRates(ratesRefresh > 0);
    const timer = setInterval(() => fetchRates(false), 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [ratesRefresh]);
  const headers = { "x-token": token };
  useEffect(() => {
    if (!reservation || provider !== "bold") return;
    let active = true;
    const path =
      session === "guest"
        ? "/auctions/guest/reservations/"
        : "/auctions/reservations/";
    axios
      .get(API + path + reservation.id + "/bold", {
        headers: { "x-token": token },
      })
      .then(({ data }) => {
        if (active) setCheckout(data.checkout);
      })
      .catch((err) => {
        if (active)
          setError(err.response?.data?.message || "No se pudo abrir Bold.");
      });
    return () => {
      active = false;
    };
  }, [reservation, provider, session, token]);
  useEffect(() => {
    if (!reservation || provider !== "bold" || boldConfirmed || submitted)
      return;
    let active = true;
    const statusPath =
      session === "guest"
        ? "/auctions/guest/reservations/"
        : "/auctions/reservations/";
    const checkStatus = () => {
      axios
        .get(API + statusPath + reservation.id + "/status", {
          headers: { "x-token": token },
        })
        .then(({ data }) => {
          if (!active) return;
          setBoldPaymentStatus(data.boldPaymentStatus || null);
          if (data.status === "confirmed") {
            if (data.auction) onUpdate?.(data.auction);
            setBoldConfirmed(true);
            setSubmitted(true);
          } else if (data.status === "rejected") {
            setBoldRejected(true);
            setSubmitted(true);
            setError("El pago fue rechazado por Bold.");
          } else if (data.status === "expired") {
            setError("La reserva venció antes de que Bold confirmara el pago.");
          }
        })
        .catch(() => {});
    };
    checkStatus();
    const timer = setInterval(checkStatus, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [
    reservation,
    provider,
    session,
    token,
    version,
    boldConfirmed,
    submitted,
    onUpdate,
  ]);
  async function reserve() {
    setBusy(true);
    setError("");
    try {
      const path =
        API +
        "/auctions/" +
        item.id +
        (session === "guest" ? "/guest/reservations" : "/reservations");
      const { data } = await axios.post(
        path,
        {
          quantity: selectedQuantity,
          expectedTotal: quote.total,
          ...(session === "guest" ? { guest } : {}),
        },
        { headers },
      );
      setReservation(data.reservation);
      onUpdate?.(data.auction);
    } catch (err) {
      if (session === "user" && [401, 403].includes(err.response?.status))
        setSession("guest");
      setError(err.response?.data?.message || "No se pudo reservar la puja.");
      setQuote(null);
      setQuoteAttempt((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }
  async function act(action, paymentReference = reference) {
    setBusy(true);
    setError("");
    try {
      const path =
        session === "guest"
          ? "/auctions/guest/reservations/" + reservation.id + "/" + action
          : "/auctions/reservations/" + reservation.id + "/user/" + action;
      const { data } = await axios.post(
        API + path,
        { reference: paymentReference },
        { headers },
      );
      onUpdate?.(data.auction);
      if (action === "submit") setSubmitted(true);
      else onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || "No se pudo actualizar la reserva.",
      );
    } finally {
      setBusy(false);
    }
  }
  const boldPaymentInProgress =
    provider === "bold" &&
    ["PENDING", "PROCESSING"].includes(boldPaymentStatus) &&
    !boldConfirmed &&
    !boldRejected &&
    remaining !== 0;
  const boldApprovalPending =
    ["PAID", "APPROVED"].includes(boldPaymentStatus) &&
    !boldConfirmed &&
    !boldRejected;
  const preventBoldCancel =
    (boldPaymentInProgress && session !== "guest") || boldApprovalPending;
  function close() {
    if (preventBoldCancel) return;
    if (busy) return;
    if (reservation && !submitted && remaining !== 0) void act("cancel");
    else onClose();
  }
  const availableNetworks = COIN_NETWORKS[cryptoCoin] || COIN_NETWORKS.USDT;
  const activeNetwork = availableNetworks.includes(cryptoNetwork)
    ? cryptoNetwork
    : availableNetworks[0];
  const selectedWallet =
    cryptoWallets.find(
      (w) => w.coin === cryptoCoin && w.network === activeNetwork,
    )?.address || "";
  const selectedRate = cryptoRates?.[cryptoCoin] || null;
  const selectedCryptoAmount = reservation
    ? formatCryptoAmount(reservation.cost, selectedRate, cryptoCoin)
    : null;
  const usdEquivalent =
    reservation && selectedRate?.cop && selectedRate?.usd
      ? (
          (Number(reservation.cost) / Number(selectedRate.cop)) *
          Number(selectedRate.usd)
        ).toFixed(2)
      : null;
  return (
    <div className="bp-overlay">
      <section
        className="bp-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Comprar puja">
        <div
          className="bp-dialog-scroll"
          tabIndex={0}
          aria-label="Contenido de la compra">
          <h2>Comprar puja</h2>
          <p>{item.title}</p>
          {submitted ? (
            <>
              <p>
                {boldConfirmed
                  ? "¡Pago aprobado por Bold! Tus pujas ya quedaron acreditadas."
                  : boldRejected
                    ? "Bold rechazó el pago. Puedes cerrar esta ventana e intentar de nuevo."
                    : "Referencia enviada. Las pujas contarán cuando el administrador confirme el pago."}
              </p>
              <button onClick={onClose}>Cerrar</button>
            </>
          ) : session === "checking" ? (
            <p>Comprobando sesión…</p>
          ) : reservation ? (
            <>
              {session === "guest" && (
                <strong>Paso 2 de 2 · Información de pago</strong>
              )}
              <p className="bp-reserve-note" role="status">
                {remaining === 0
                  ? "La reserva venció."
                  : remaining != null
                    ? "Tiempo restante · " +
                      Math.floor(remaining / 60) +
                      ":" +
                      String(remaining % 60).padStart(2, "0")
                    : "Reserva activa"}
              </p>
              <p>
                {reservation.quantity}{" "}
                {reservation.quantity === 1
                  ? "puja reservada"
                  : "pujas reservadas"}
              </p>
              <p className="bp-payment-amount">
                Total a pagar · <strong>{money(reservation.cost)}</strong>
              </p>
              <div
                className="bp-tabs"
                role="tablist"
                aria-label="Método de pago">
                <button
                  type="button"
                  role="tab"
                  aria-selected={paymentTab === "default"}
                  className={
                    "bp-tab" + (paymentTab === "default" ? " active" : "")
                  }
                  onClick={() => setPaymentTab("default")}>
                  {provider === "bold" ? "Pago con Bold" : "Pago Bre-B"}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={paymentTab === "crypto"}
                  className={
                    "bp-tab" + (paymentTab === "crypto" ? " active" : "")
                  }
                  onClick={() => setPaymentTab("crypto")}>
                  Criptomonedas
                </button>
              </div>
              {paymentTab === "crypto" ? (
                <div className="bp-crypto">
                  <div className="bp-crypto-rates">
                    <div className="bp-crypto-rates-head">
                      <small>Conversor en tiempo real</small>
                      <button
                        type="button"
                        className="bp-secondary bp-rates-refresh"
                        onClick={() => setRatesRefresh((n) => n + 1)}>
                        {ratesStatus === "loading"
                          ? "Actualizando…"
                          : "Actualizar tasa"}
                      </button>
                    </div>
                    {ratesStatus === "error" ? (
                      <p className="bp-reserve-note">
                        No se pudo obtener la tasa en vivo. Verifica tu conexión
                        e intenta de nuevo.
                      </p>
                    ) : (
                      <div className="bp-crypto-selection">
                        <label htmlFor="crypto-coin">Moneda</label>
                        <select
                          id="crypto-coin"
                          value={cryptoCoin}
                          onChange={(e) => {
                            const coin = e.target.value;
                            setCryptoCoin(coin);
                            const nets = COIN_NETWORKS[coin] || [];
                            if (!nets.includes(cryptoNetwork))
                              setCryptoNetwork(nets[0] || "TRX");
                            setCryptoCopied(false);
                            setCryptoAmountCopied(false);
                          }}>
                          {CRYPTO_COINS.map((coin) => (
                            <option key={coin} value={coin}>
                              {coin}
                            </option>
                          ))}
                        </select>
                        <div className="bp-crypto-rate-card active">
                          <span>{cryptoCoin}</span>
                          <strong>
                            {selectedCryptoAmount
                              ? `${selectedCryptoAmount} ${cryptoCoin}`
                              : "Calculando monto…"}
                          </strong>
                          <small>
                            {selectedRate?.cop
                              ? `1 ${cryptoCoin} ≈ ${money(Math.round(selectedRate.cop))}`
                              : "Cargando tasa…"}
                          </small>
                        </div>
                      </div>
                    )}
                    {ratesUpdatedAt && (
                      <small className="bp-reserve-note">
                        Tasa actualizada:{" "}
                        {new Date(ratesUpdatedAt).toLocaleTimeString("es-CO")} ·
                        Refresco automático cada 20s
                      </small>
                    )}
                  </div>
                  <div className="bp-crypto-group">
                    <small>Red</small>
                    <div className="bp-crypto-pills">
                      {availableNetworks.map((net) => (
                        <button
                          key={net}
                          type="button"
                          className={
                            "bp-crypto-pill" +
                            (activeNetwork === net ? " active" : "")
                          }
                          onClick={() => {
                            setCryptoNetwork(net);
                            setCryptoCopied(false);
                          }}>
                          {net}
                        </button>
                      ))}
                    </div>
                  </div>
                  {selectedCryptoAmount && (
                    <div className="bp-crypto-amount-box">
                      <div>
                        <small>Monto exacto a enviar ({cryptoCoin})</small>
                        <strong>
                          {selectedCryptoAmount} {cryptoCoin}
                        </strong>
                        {usdEquivalent && (
                          <small className="bp-reserve-note">
                            ≈ ${usdEquivalent} USD
                          </small>
                        )}
                        <small className="bp-crypto-cop-value">
                          Precio de la puja · {money(reservation.cost)}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="bp-secondary"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              selectedCryptoAmount,
                            );
                            setCryptoAmountCopied(true);
                          } catch {
                            setError("No se pudo copiar el monto.");
                          }
                        }}>
                        {cryptoAmountCopied ? "Copiado" : "Copiar monto"}
                      </button>
                    </div>
                  )}
                  <div className="bp-crypto-wallet">
                    <small>
                      Wallet destino ({cryptoCoin} · {activeNetwork})
                    </small>
                    {selectedWallet ? (
                      <>
                        <div className="bp-crypto-wallet-qr">
                          <QRCodeSVG value={selectedWallet} size={144} level="M" includeMargin />
                          <small>Escanea para usar esta dirección</small>
                        </div>
                        <div className="bp-breb-key">
                          <b style={{ wordBreak: "break-all" }}>
                            {selectedWallet}
                          </b>
                          <button
                            type="button"
                            className="bp-secondary"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(
                                  selectedWallet,
                                );
                                setCryptoCopied(true);
                              } catch {
                                setError(
                                  "No se pudo copiar la wallet. Puedes seleccionarla manualmente.",
                                );
                              }
                            }}>
                            {cryptoCopied ? "Copiada" : "Copiar"}
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="bp-reserve-note">
                        Wallet aún no configurada para {cryptoCoin} en{" "}
                        {activeNetwork}.
                      </p>
                    )}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const amtTag = selectedCryptoAmount
                        ? ` · ${selectedCryptoAmount} ${cryptoCoin}`
                        : "";
                      const fullRef =
                        `[CRYPTO ${cryptoCoin}/${activeNetwork}${amtTag}] ${cryptoRef.trim()}`.slice(
                          0,
                          150,
                        );
                      void act("submit", fullRef);
                    }}>
                    <label>
                      Hash / Referencia de transacción
                      <input
                        required
                        maxLength={120}
                        value={cryptoRef}
                        onChange={(e) => setCryptoRef(e.target.value)}
                        placeholder="Ingresa el hash o ID de la transferencia"
                      />
                    </label>
                    <button
                      disabled={busy || remaining === 0 || !selectedWallet}>
                      Enviar comprobante para revisión
                    </button>
                  </form>
                </div>
              ) : provider === "bold" ? (
                <>
                  {checkout ? (
                    <BoldCheckout checkout={checkout} />
                  ) : (
                    <p>Cargando botón de Bold…</p>
                  )}
                  {boldPaymentInProgress && session !== "guest" && (
                    <p
                      className="bp-payment-progress"
                      role="status"
                      aria-live="polite">
                      Realizando el pago, no cierre esta ventana hasta no
                      finalizar el pago.
                    </p>
                  )}
                  <p className="bp-reserve-note">
                    Completa el pago en Bold. Al confirmarse, tus pujas se
                    aprobarán automáticamente.
                  </p>
                </>
              ) : (
                <>
                  <BrebDetails
                    {...{
                      payment,
                      copied,
                      setCopied,
                      qrFailed,
                      setQrFailed,
                      setError,
                    }}
                  />
                  <p className="bp-reserve-note">
                    Escanea el QR o utiliza la llave para pagar. Envía la
                    referencia antes de que venza la reserva.
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void act("submit");
                    }}>
                    <label>
                      Referencia del pago
                      <input
                        required
                        maxLength={150}
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                      />
                    </label>
                    <button disabled={busy || remaining === 0}>
                      Enviar para revisión
                    </button>
                  </form>
                </>
              )}
            </>
          ) : (
            <>
              <p>
                Vendidas {item.soldBids ?? 0} de {item.plan?.totalBids ?? "—"}.
              </p>
              <div className="bp-quantity">
                <label htmlFor="bid-quantity">Cantidad de pujas</label>
                <div className="bp-quantity-control">
                  <button
                    type="button"
                    aria-label="Reducir cantidad"
                    disabled={selectedQuantity <= 1}
                    onClick={() =>
                      setQuantity(String(Math.max(1, selectedQuantity - 1)))
                    }>
                    −
                  </button>
                  <input
                    id="bid-quantity"
                    type="number"
                    min="1"
                    max={maxQuantity}
                    step="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    disabled={
                      selectedQuantity >= maxQuantity || maxQuantity < 1
                    }
                    onClick={() =>
                      setQuantity(
                        String(
                          Math.min(
                            maxQuantity,
                            Math.max(1, selectedQuantity + 1),
                          ),
                        ),
                      )
                    }>
                    +
                  </button>
                </div>
                <small>{maxQuantity} disponibles para esta compra</small>
                {quote && quote.quantity === selectedQuantity && (
                  <>
                    <p>
                      Precio por puja · {money(quote.costs[0])}
                      {quote.quantity > 1 && (
                        <> a {money(quote.costs[quote.quantity - 1])}</>
                      )}
                    </p>
                    <p className="bp-payment-amount">
                      Total a pagar · <strong>{money(quote.total)}</strong>
                    </p>
                    {quote.quantity > 1 && (
                      <details>
                        <summary>Ver precio de cada puja</summary>
                        <ol className="bp-cost-list">
                          {quote.costs.map((cost, index) => (
                            <li key={index}>{money(cost)}</li>
                          ))}
                        </ol>
                      </details>
                    )}
                  </>
                )}
                {quoteError && (
                  <p role="alert">
                    {quoteError}{" "}
                    <button
                      type="button"
                      onClick={() => setQuoteAttempt((n) => n + 1)}>
                      Reintentar
                    </button>
                  </p>
                )}
              </div>
              {session === "guest" && (
                <form
                  id="guest-bid-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void reserve();
                  }}>
                  <strong>Paso 1 de 2 · Tus datos</strong>
                  {[
                    ["name", "Nombre", "text", "given-name"],
                    ["lastname", "Apellido", "text", "family-name"],
                    ["phone", "Teléfono", "tel", "tel"],
                    ["email", "Correo", "email", "email"],
                  ].map(([field, label, type, auto]) =>
                    field === "phone" ? (
                      <div key={field}>
                        <label htmlFor="guest-phone">{label}</label>
                        <BaseInput
                          classs="inputs normal"
                          id="guest-phone"
                          name="phone"
                          value={guest.phone}
                          required
                          onChange={(e) =>
                            setGuest((prev) => ({
                              ...prev,
                              phone: e.target.value,
                            }))
                          }
                        />
                      </div>
                    ) : (
                      <label key={field}>
                        {label}
                        <input
                          required
                          type={type}
                          autoComplete={auto}
                          maxLength={field === "email" ? 254 : 150}
                          value={guest[field]}
                          onChange={(e) =>
                            setGuest((prev) => ({
                              ...prev,
                              [field]: e.target.value,
                            }))
                          }
                        />
                      </label>
                    ),
                  )}
                </form>
              )}
              {session === "user" &&
                provider !== "bold" &&
                (paymentStatus === "loading" ? (
                  <p>Cargando datos de pago…</p>
                ) : paymentStatus === "error" ? (
                  <p>
                    No se pudieron cargar los datos de pago.{" "}
                    <button
                      type="button"
                      className="bp-secondary"
                      onClick={() => {
                        setPaymentStatus("loading");
                        setAttempt((a) => a + 1);
                      }}>
                      Reintentar
                    </button>
                  </p>
                ) : (
                  <BrebDetails
                    {...{
                      payment,
                      copied,
                      setCopied,
                      qrFailed,
                      setQrFailed,
                      setError,
                    }}
                  />
                ))}
              {session === "guest" && paymentStatus === "error" && (
                <button
                  type="button"
                  className="bp-secondary"
                  onClick={() => {
                    setPaymentStatus("loading");
                    setAttempt((a) => a + 1);
                  }}>
                  Reintentar datos de pago
                </button>
              )}
              <button
                type={session === "guest" ? "submit" : "button"}
                form={session === "guest" ? "guest-bid-form" : undefined}
                disabled={
                  busy ||
                  !quote ||
                  quote.quantity !== selectedQuantity ||
                  item.status === "closed" ||
                  (provider !== "bold" &&
                    (!payment?.key || !payment?.qr || qrFailed))
                }
                onClick={session === "user" ? reserve : undefined}>
                {session === "guest"
                  ? "Continuar al pago"
                  : selectedQuantity === 1
                    ? "Pagar puja"
                    : "Pagar pujas"}
              </button>
              <p className="bp-reserve-note">
                Las pujas se reservarán por 2 horas. Paga ahora y consigue el
                precio actual.
              </p>
              {provider !== "bold" && (
                <p className="bp-reserve-note">
                  Pulsa el botón de pago antes de realizar la transferencia.
                </p>
              )}
              {provider === "breb" &&
                paymentStatus === "ready" &&
                (!payment?.key || !payment?.qr) && (
                  <p className="bp-reserve-note">
                    El administrador debe configurar la llave y el QR Bre-B.
                  </p>
                )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {!submitted && (
            <button
              className="bp-secondary"
              disabled={busy || preventBoldCancel}
              onClick={close}>
              {boldConfirmed ? "Cerrar" : "Cancelar"}
            </button>
          )}
        </div>
        {boldApprovalPending && (
          <div className="bp-approval-overlay" role="status" aria-live="polite">
            <div className="bp-approval-loading">
              <span className="bp-approval-spinner" aria-hidden="true" />
              <strong>Aprobando Pago, espere por favor</strong>
              <small>Bold confirmó el pago. Estamos registrando tus pujas.</small>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
