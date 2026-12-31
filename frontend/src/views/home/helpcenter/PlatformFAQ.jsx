import { Link } from "react-router-dom";
import "../legal/platformPolicies.scss";

export const groups = [
  [
    "Participación",
    [
      [
        "¿Necesito una cuenta?",
        "Puedes explorar sin iniciar sesión. Para comprar pujas, inicia sesión o completa los datos de invitado cuando el formulario lo permita.",
      ],
      [
        "¿Qué compro al pujar?",
        "Compras una o varias pujas de la subasta al precio mostrado. La compra no garantiza que obtengas el producto.",
      ],
      [
        "¿Cómo sé cuántas pujas quedan?",
        "La tarjeta muestra las pujas restantes. Al abrir la compra también puedes ver la disponibilidad, que descuenta las reservas activas.",
      ],
      [
        "¿Puedo comprar varias pujas?",
        "Sí. Elige la cantidad en la ventana de compra. Verás el precio de cada puja y el total antes de reservar.",
      ],
    ],
  ],
  [
    "Precios y reservas",
    [
      [
        "¿Por qué cambia el precio de la puja?",
        "Cada subasta define un precio inicial y final. El sistema distribuye el incremento entre las posiciones disponibles. El total se calcula con las posiciones que reservas.",
      ],
      [
        "¿Cuánto dura mi reserva?",
        "La ventana indica el tiempo disponible. Las reservas de usuarios duran dos minutos y las de invitados cinco. Al vencer o cancelarse, las posiciones pueden volver a venderse.",
      ],
      [
        "¿Qué pasa si varias personas compran al mismo tiempo?",
        "Cada reserva recibe posiciones disponibles individuales. El precio de una reserva activa se conserva durante su plazo.",
      ],
      [
        "¿Cómo confirmo el pago?",
        "Sigue las instrucciones del medio de pago mostrado. Cuando corresponda, envía la referencia o la orden a revisión. Las pujas cuentan como vendidas al confirmarse el pago.",
      ],
    ],
  ],
  [
    "Resultado y ayuda",
    [
      [
        "¿Cuándo termina una subasta?",
        "Cuando se confirma la venta de todas las pujas disponibles para esa subasta.",
      ],
      [
        "¿Quién gana el producto?",
        "El sistema registra como ganador de la subasta, al participante con la mayor cantidad de pujas adquiridas.",
      ],
      [
        "¿Cuánto tarda en llegar el producto?",
        "Luego de anunciar el ganador del producto y el usuario aún no ha completado sus datos de perfil, deberá proceder a completar su perfil para poder solicitar el envío de su producto a la dirección suministrada. el producto estará en su domicilio en un plazo de 48 a 72 horas una vez haya solicitado el envío del producto.",
      ],
      [
        "¿Qué hago si pagué y no aparece la compra?",
        "Conserva tu comprobante y presenta una solicitud por PQRS con la referencia y los datos de la subasta para que el equipo revise el caso.",
      ],
    ],
  ],
];
export function PlatformFAQ() {
  return (
    <main className="platform-policy">
      <span>Ayuda</span>
      <h1>Cómo funciona</h1>
      {groups.map(([title, questions]) => (
        <section key={title}>
          <h2>{title}</h2>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      ))}
      <p>
        ¿Necesitas ayuda? <Link to="/pqrs">Enviar una PQRS</Link>
      </p>
    </main>
  );
}
