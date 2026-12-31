import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import styled from "styled-components";
import { MultiDropZone } from "../../../../components/MultiDropZone";
import { useRealtimeVersion } from "../../../../hooks/useRealtimeVersion";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");

export const ClientTestimonials = () => {
  const version = useRealtimeVersion();
  const [realName, setRealName] = useState("Cliente");
  const [wonAuctions, setWonAuctions] = useState([]);
  const [published, setPublished] = useState([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState("");
  const [productTitle, setProductTitle] = useState("");
  const [bidsBought, setBidsBought] = useState(0);
  const [useAlias, setUseAlias] = useState(false);
  const [alias, setAlias] = useState("");
  const [city, setCity] = useState("");
  const [quote, setQuote] = useState("");
  const [images, setImages] = useState([]);
  const [uploadStatus, setUploadStatus] = useState("idle");
  const [uploadKey, setUploadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  const token = localStorage.getItem("tokenUser") || sessionStorage.getItem("tokenUser");

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get(`${API}/testimonials/my`, {
        headers: { "x-token": token },
      });
      setRealName(data.realName || "Cliente");
      setCity((prev) => prev || data.city || "");
      const won = Array.isArray(data.wonAuctions) ? data.wonAuctions : [];
      setWonAuctions(won);
      setPublished(Array.isArray(data.testimonials) ? data.testimonials : []);
      if (won.length > 0 && !selectedAuctionId && !productTitle) {
        setSelectedAuctionId(String(won[0].id));
        setProductTitle(won[0].title);
        setBidsBought(won[0].bidsBought || 0);
      }
    } catch {
      /* ignore initial error */
    }
  }, [token, selectedAuctionId, productTitle]);

  useEffect(() => {
    void loadData();
  }, [loadData, version]);

  const handleAuctionSelect = (e) => {
    const val = e.target.value;
    setSelectedAuctionId(val);
    const found = wonAuctions.find((a) => String(a.id) === val);
    if (found) {
      setProductTitle(found.title);
      setBidsBought(found.bidsBought || 0);
    } else {
      setBidsBought(0);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });

    if (useAlias && !alias.trim()) {
      setStatusMsg({ type: "error", text: "Escribe el alias que deseas mostrar." });
      return;
    }
    if (!images.length) {
      setStatusMsg({ type: "error", text: "Sube una imagen de tu premio o testimonio." });
      return;
    }

    let productImage = images[0];
    try {
      const parsed = new URL(productImage, window.location.origin);
      if (parsed.pathname.startsWith("/uploads/")) {
        productImage = parsed.pathname;
      }
    } catch {
      /* keep relative URL */
    }

    setBusy(true);
    try {
      await axios.post(
        `${API}/testimonials`,
        {
          auctionId: selectedAuctionId ? Number(selectedAuctionId) : null,
          productTitle,
          bidsBought,
          useAlias,
          alias: useAlias ? alias.trim() : "",
          city,
          quote,
          productImage,
        },
        { headers: { "x-token": token } }
      );
      setQuote("");
      setAlias("");
      setImages([]);
      setUploadKey((k) => k + 1);
      setUploadStatus("idle");
      setStatusMsg({ type: "success", text: "¡Testimonio publicado! Ya es visible en la página principal." });
      await loadData();
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err.response?.data?.message || "No se pudo publicar el testimonio.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Wrapper className="cp-dashboard">
      <section className="cp-panel">
        <h1>Publicar testimonio</h1>
        <p>Comparte tu experiencia y la foto de tu premio con la comunidad de Pujando.</p>
      </section>

      <section className="cp-panel">
        <form className="tm-form" onSubmit={handleSubmit}>
          {wonAuctions.length > 0 && (
            <label className="tm-field">
              <span>Subasta ganada</span>
              <select value={selectedAuctionId} onChange={handleAuctionSelect}>
                {wonAuctions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({a.bidsBought} pujas)
                  </option>
                ))}
                <option value="">Otro producto</option>
              </select>
            </label>
          )}

          <div className="tm-row">
            <label className="tm-field">
              <span>Producto ganado *</span>
              <input
                required
                maxLength={255}
                placeholder="Ej. Portátil Gamer RTX 4060"
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
              />
            </label>
            <label className="tm-field">
              <span>Ciudad</span>
              <input
                maxLength={100}
                placeholder="Ej. Bogotá"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </label>
          </div>

          <div className="tm-identity">
            <span className="tm-label">Nombre a mostrar en el testimonio *</span>
            <div className="tm-radios">
              <label className="tm-radio">
                <input
                  type="radio"
                  name="identityMode"
                  checked={!useAlias}
                  onChange={() => setUseAlias(false)}
                />
                <span>Usar mi nombre real ({realName})</span>
              </label>
              <label className="tm-radio">
                <input
                  type="radio"
                  name="identityMode"
                  checked={useAlias}
                  onChange={() => setUseAlias(true)}
                />
                <span>Usar un alias</span>
              </label>
            </div>
            {useAlias && (
              <input
                className="tm-alias-input"
                required
                maxLength={150}
                placeholder="Escribe tu alias público (ej. CampeónTech)"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
              />
            )}
          </div>

          <div className="tm-field">
            <span>Sube una selfie sosteniendo el premio.*</span>
            <MultiDropZone
              key={uploadKey}
              id="testimonial-image"
              name="img_url"
              type="file"
              maxFiles={1}
              setImages={setImages}
              onStatusChange={setUploadStatus}
            />
          </div>

          <label className="tm-field">
            <span>Tu testimonio *</span>
            <textarea
              required
              rows={4}
              minLength={10}
              placeholder="Cuéntanos cómo fue tu experiencia ganando y recibiendo el producto..."
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
            />
          </label>

          {statusMsg.text && (
            <p className={statusMsg.type === "error" ? "tm-msg error" : "tm-msg success"} role="status">
              {statusMsg.text}
            </p>
          )}

          <div className="tm-actions">
            <button type="submit" disabled={busy || uploadStatus === "uploading"}>
              {busy ? "Publicando..." : "Publicar testimonio"}
            </button>
          </div>
        </form>
      </section>

      {published.length > 0 && (
        <section className="cp-panel">
          <h2>Mis testimonios publicados</h2>
          <div className="tm-list">
            {published.map((t) => (
              <article className="tm-item" key={t.id}>
                <img src={t.productImage} alt={t.productTitle} />
                <div>
                  <strong>{t.productTitle}</strong>
                  <small>
                    Publicado como: {t.winnerName} {t.useAlias ? "(Alias)" : "(Nombre real)"}
                    {t.city ? ` · ${t.city}` : ""}
                  </small>
                  <p>“{t.quote}”</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </Wrapper>
  );
};

const Wrapper = styled.div`
  .tm-form {
    display: grid;
    gap: 16px;
  }
  .tm-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
  .tm-field {
    display: grid;
    gap: 6px;
  }
  .tm-form .tm-field span,
  .tm-form .tm-label {
    font-size: 13px;
    font-weight: 600;
    color: #C7C7CF;
  }
  .tm-form .tm-field input,
  .tm-form .tm-field select,
  .tm-form .tm-field textarea,
  .tm-form .tm-alias-input {
    width: 100%;
    min-width: 0;
    padding: 10px 12px;
    border: 1px solid #2E333D;
    border-radius: 9px;
    font-size: 14px;
    color: #FFFFFF;
    background: #121418;

    &::placeholder {
      color: #71717A;
    }

    &:focus {
      outline: none;
      border-color: #FFC107;
      box-shadow: 0 0 0 3px rgba(255, 193, 7, 0.22);
    }
  }
  .tm-identity {
    display: grid;
    gap: 8px;
    padding: 12px;
    border: 1px solid #2A2E37;
    border-radius: 10px;
    background: #121418;
  }
  .tm-radios {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
  .tm-radio {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    color: #EDEDEF;
    cursor: pointer;

    input {
      accent-color: #FFC107;
    }
  }
  .tm-msg {
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 13.5px;
    font-weight: 600;
  }
  .tm-msg.success {
    background: rgba(123, 216, 138, 0.12);
    border: 1px solid rgba(123, 216, 138, 0.35);
    color: #7BD88A;
  }
  .tm-msg.error {
    background: rgba(229, 72, 77, 0.12);
    border: 1px solid rgba(229, 72, 77, 0.35);
    color: #FF8A8A;
  }
  .tm-actions {
    display: flex;
    justify-content: flex-end;
  }
  .tm-actions button {
    border: 0;
    border-radius: 9px;
    padding: 11px 22px;
    background: #FFC107;
    color: #111317;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;

    &:hover:not(:disabled) {
      background: #F5B800;
    }
  }
  .tm-actions button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .tm-list {
    display: grid;
    gap: 12px;
    margin-top: 12px;
  }
  .tm-item {
    display: grid;
    grid-template-columns: 88px 1fr;
    gap: 12px;
    padding: 12px;
    border: 1px solid #2A2E37;
    border-radius: 10px;
    background: #121418;
    align-items: start;
  }
  .tm-item img {
    width: 88px;
    height: 66px;
    object-fit: cover;
    border-radius: 8px;
    background: #121418;
  }
  .tm-item strong {
    display: block;
    color: #FFFFFF;
    font-size: 15px;
  }
  .tm-item small {
    display: block;
    color: #9CA3AF;
    font-size: 12px;
    margin: 2px 0 6px;
  }
  .tm-item p {
    color: #C7C7CF;
    font-style: italic;
    font-size: 13.5px;
    margin: 0;
  }
  @media (max-width: 700px) {
    .tm-row {
      grid-template-columns: 1fr;
    }
    .tm-item {
      grid-template-columns: 1fr;
    }
  }
`;
