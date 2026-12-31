/* eslint-disable react/prop-types */
export function BoldCheckout({ checkout }) {
  if (!checkout?.url) {
    return <p className="bp-reserve-note">Preparando pasarela de pago Bold…</p>;
  }

  return (
    <div style={{ display: "grid", gap: "8px" }}>
      <iframe
        src={checkout.url}
        title="Pasarela de pago Bold"
        allow="payment *"
        style={{
          width: "100%",
          height: "480px",
          border: "1px solid #2A2E37",
          borderRadius: "10px",
          background: "#121418",
        }}
      />
      <a
        href={checkout.url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          fontSize: "12.5px",
          color: "#FFC107",
          textAlign: "center",
          textDecoration: "underline",
        }}
      >
        Si la ventana de pago no carga, ábrela en una nueva pestaña
      </a>
    </div>
  );
}
