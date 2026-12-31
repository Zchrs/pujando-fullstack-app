import styled from "styled-components";
import { getImg } from "../../../../globalActions";

export const About = () => {
  return (
    <AbOut id="about">
      <div className="about-hero">
        <img
          loading="lazy"
          className="about-hero__bg"
          src={getImg("jpg", "mision", "jpg")}
          alt=""
        />
        <div className="about-hero__content">
          <span className="about-badge">Sobre la plataforma</span>
          <h1>¿Qué es Pujando.co?</h1>
          <p>
            <strong>Pujando.co</strong> es una plataforma de subastas en línea en
            tiempo real donde puedes participar por productos de tecnología,
            vehículos, hogar, coleccionables y moda a través de un sistema de
            pujas transparente, verificable y actualizado al instante.
          </p>
        </div>
      </div>

      <div className="about-sections">
        <section id="mecanica" className="about-card">
          <div className="about-card__head">
            <span className="about-card__num">01</span>
            <h2>Mecánica de las subastas</h2>
          </div>
          <p>
            Cada subasta publicada cuenta con un plan definido de cupos de puja
            disponibles. A medida que avanza la participación, el valor de cada
            puja se calcula de forma progresiva entre el costo mínimo y máximo
            establecido para el artículo.
          </p>
          <ul>
            <li>
              <strong>Cupos limitados por subasta:</strong> cada producto tiene un
              número máximo de pujas disponibles visibles en todo momento.
            </li>
            <li>
              <strong>Compra individual o por lote:</strong> puedes cotizar y
              reservar una o varias pujas en una misma operación según la
              disponibilidad actual.
            </li>
            <li>
              <strong>Cierre automático:</strong> cuando se completan y confirman
              los cupos de la subasta, esta pasa a estado cerrado y se registra
              el resultado.
            </li>
          </ul>
        </section>

        <section id="funcionamiento" className="about-card">
          <div className="about-card__head">
            <span className="about-card__num">02</span>
            <h2>Cómo funciona paso a paso</h2>
          </div>
          <div className="about-steps">
            <div className="about-step">
              <h3>1. Elige una subasta</h3>
              <p>
                Explora el catálogo o las subastas activas en el inicio y revisa
                el precio de referencia, las pujas disponibles y el valor de la
                siguiente puja.
              </p>
            </div>
            <div className="about-step">
              <h3>2. Reserva tus pujas</h3>
              <p>
                Indica cuántas pujas deseas adquirir. Puedes participar con tu
                cuenta registrada o ingresar tus datos básicos como invitado.
              </p>
            </div>
            <div className="about-step">
              <h3>3. Completa el pago</h3>
              <p>
                Realiza el pago dentro del tiempo de reserva mediante los medios
                habilitados (pasarela Bold, llave/QR Bre-B o criptomonedas) y
                reporta la referencia si aplica.
              </p>
            </div>
            <div className="about-step">
              <h3>4. Seguimiento en vivo</h3>
              <p>
                Una vez confirmado el pago, tus pujas quedan acreditadas y puedes
                seguir el avance de la subasta en tiempo real desde la
                plataforma.
              </p>
            </div>
          </div>
        </section>

        <section id="terminos" className="about-card">
          <div className="about-card__head">
            <span className="about-card__num">03</span>
            <h2>Términos y condiciones</h2>
          </div>
          <ul>
            <li>
              <strong>Requisitos de participación:</strong> los participantes
              deben ser mayores de edad y suministrar información veraz de
              nombre, correo electrónico y teléfono para validar sus pujas y
              notificar resultados.
            </li>
            <li>
              <strong>Reservas temporales:</strong> al iniciar una compra de
              pujas se bloquean los cupos temporalmente. Si el pago no se
              completa o no se envía antes de que expire el contador, la reserva
              se cancela y los cupos vuelven a estar disponibles.
            </li>
            <li>
              <strong>Validación de pagos:</strong> los pagos por pasarela se
              confirman automáticamente al recibir la notificación del proveedor;
              los pagos por BOLD o criptomonedas quedan en revisión hasta
              verificar la referencia de transacción.
            </li>
            <li>
              <strong>Política de pujas:</strong> una vez confirmada una puja y
              acreditada en la subasta, no es reembolsable ni transferible a
              otro artículo, salvo cancelación de la subasta por parte de la
              administración.
            </li>
            <li>
              <strong>Adjudicación y entrega:</strong> el ganador será
              contactado mediante los datos registrados en su cuenta o reserva
              para coordinar la verificación de identidad y la entrega del
              producto.
            </li>
            <li>
              <strong>Uso adecuado:</strong> cualquier intento de manipulación,
              uso de cuentas falsas, referencias fraudulentas o abuso de reservas
              sin pago podrá conllevar la suspensión de la cuenta y la anulación
              de las participaciones involucradas.
            </li>
          </ul>
        </section>
      </div>
    </AbOut>
  );
};

const AbOut = styled.div`
  width: 100%;
  background: var(--bg-primary, #0b0c10);
  color: #f5f5f7;
  padding-bottom: 72px;

  .about-hero {
    position: relative;
    overflow: hidden;
    background: var(--bg-primary-soft, #12141c);
    padding: 150px 24px 80px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .about-hero__bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: grayscale(100%);
    opacity: 0.08;
    pointer-events: none;
  }

  .about-hero__content {
    position: relative;
    max-width: 960px;
    margin: 0 auto;
    display: grid;
    gap: 18px;
  }

  .about-badge {
    width: fit-content;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(255, 193, 7, 0.14);
    border: 1px solid rgba(255, 193, 7, 0.35);
    color: #ffc107;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .about-hero__content h1 {
    margin: 0;
    font-size: clamp(2rem, 4vw, 3.2rem);
    font-weight: 800;
    color: #ffffff;
  }

  .about-hero__content p {
    margin: 0;
    font-size: 1.15rem;
    line-height: 1.7;
    color: rgba(245, 245, 247, 0.85);
    max-width: 78ch;
  }

  .about-sections {
    max-width: 960px;
    margin: 40px auto 0;
    padding: 0 24px;
    display: grid;
    gap: 24px;
  }

  .about-card {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 16px;
    padding: 28px;
    display: grid;
    gap: 16px;
  }

  .about-card__head {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .about-card__num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: rgba(255, 193, 7, 0.14);
    color: #ffc107;
    font-weight: 800;
    font-size: 14px;
    flex-shrink: 0;
  }

  .about-card h2 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 800;
    color: #ffffff;
  }

  .about-card p {
    margin: 0;
    font-size: 1rem;
    line-height: 1.65;
    color: rgba(245, 245, 247, 0.82);
  }

  .about-card ul {
    margin: 0;
    padding-left: 20px;
    display: grid;
    gap: 10px;
    color: rgba(245, 245, 247, 0.85);
    line-height: 1.6;
  }

  .about-card li strong {
    color: #ffffff;
  }

  .about-steps {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .about-step {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    padding: 18px;
    display: grid;
    gap: 8px;
  }

  .about-step h3 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 700;
    color: #ffc107;
  }

  @media (max-width: 720px) {
    .about-hero {
      padding: 120px 18px 56px;
    }

    .about-sections {
      padding: 0 18px;
    }

    .about-card {
      padding: 20px;
    }

    .about-steps {
      grid-template-columns: 1fr;
    }
  }
`;
