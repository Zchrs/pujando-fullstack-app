/* eslint-disable react/prop-types */
import { Link } from "react-router-dom";
import "./platformPolicies.scss";

const operator = import.meta.env.VITE_LEGAL_OPERATOR_NAME;
const address = import.meta.env.VITE_LEGAL_OPERATOR_ADDRESS;
const email = import.meta.env.VITE_LEGAL_OPERATOR_EMAIL;
const phone = import.meta.env.VITE_LEGAL_OPERATOR_PHONE;

function Policy({ title, sections }) {
  return (
    <main className="platform-policy">
      <span>Información legal · Pujando</span>
      <h1>{title}</h1>
      <p>
        {operator || "Operador de Pujando"}
        {address && <> · {address}</>}
        {phone && <> · {phone}</>}
        {email && <> · {email}</>}
      </p>
      <nav aria-label="Documentos legales">
        <Link to="/legal">Términos</Link>
        <Link to="/privacy-policy">Privacidad</Link>
        <Link to="/data-treatment">Tratamiento de datos</Link>
      </nav>
      {sections.map(([heading, body]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>{body}</p>
        </section>
      ))}
      <p>
        Para consultas o reclamaciones utiliza el{" "}
        <Link to="/pqrs">canal de PQRS</Link>.
      </p>
    </main>
  );
}

export function PlatformTerms() {
  return (
    <Policy
      title="Términos y condiciones"
      sections={[
        [
          "Alcance",
          "Pujando es una plataforma de subastas en línea. Estos términos regulan la consulta de productos, la compra de pujas y la participación en subastas. Consulta las condiciones específicas de cada producto antes de participar.",
        ],
        [
          "Registro y participación",
          "Puedes consultar el catálogo sin cuenta. Para comprar pujas, inicia sesión o proporciona los datos solicitados como invitado. Debes tener capacidad legal para contratar, suministrar información veraz y mantener el control de tu cuenta.",
        ],
        [
          "Precio y cantidad de pujas",
          "Cada subasta informa el precio comercial del artículo, la cantidad de pujas y sus condiciones. El costo de las pujas aumenta entre los valores inicial y final configurados. Antes de pagar verás la cantidad elegida y el total en pesos colombianos. Comprar una puja no garantiza obtener el artículo.",
        ],
        [
          "Reservas y pagos",
          "La reserva conserva el precio asignado durante el plazo indicado en pantalla. Si vence o se cancela, las posiciones pueden volver a estar disponibles. El pago debe verificarse para que las pujas se consideren vendidas. Conserva el comprobante y comunica cualquier cobro sin confirmación por el canal de PQRS.",
        ],
        [
          "Finalización y adjudicación",
          "La subasta finaliza cuando se confirma la venta de todas sus pujas. El sistema registra al participante con el mayor número de pujas adquiridas durante la subasta. La entrega y sus condiciones deberán informarse al ganador; revisa las características del artículo antes de comprar.",
        ],
        [
        "Perfil y envíos",
        "Luego de anunciar el ganador del producto y el usuario aún no ha completado sus datos de perfil, deberá proceder a completar su perfil para poder solicitar el envío de su producto a la dirección suministrada. el producto estará en su domicilio en un plazo de 48 a 72 horas una vez haya solicitado el envío del producto."
        ],
        [
          "Derechos del consumidor",
          "Puedes presentar peticiones, quejas y reclamaciones por el canal de PQRS. Se respetarán las garantías, el retracto y la reversión del pago cuando procedan conforme a la Ley 1480 de 2011 y demás normas aplicables. Ninguna cláusula limita derechos irrenunciables.",
        ],
        [
          "Uso del sitio",
          "No está permitido suplantar a otras personas, presentar comprobantes falsos, interferir con las subastas ni utilizar contenidos ajenos sin autorización. Los contenidos pertenecen a sus respectivos titulares.",
        ],
        [
          "Datos y cambios",
          "El tratamiento de datos se describe en la política correspondiente. Los cambios en estas condiciones se publicarán en el sitio y no modificarán retroactivamente compras ya confirmadas.",
        ],
      ]}
    />
  );
}

export function PlatformPrivacy() {
  return (
    <Policy
      title="Política de privacidad"
      sections={[
        [
          "Información que recopilamos",
          "Según tu interacción, podemos tratar nombre, apellidos, correo, teléfono, datos de cuenta, reservas, historial de pujas, referencias de pago y comunicaciones de soporte. Los datos de pago se gestionan mediante el medio seleccionado; evita enviar números completos de tarjetas por PQRS.",
        ],
        [
          "Finalidades",
          "Usamos la información para gestionar cuentas, reservas, pagos, adjudicaciones, notificaciones y solicitudes, prevenir usos indebidos y cumplir obligaciones legales. Las comunicaciones comerciales requieren la autorización correspondiente.",
        ],
        [
          "Compartición",
          "Podemos comunicar datos necesarios a proveedores que prestan servicios de pago o de operación, y a autoridades cuando la ley lo exija. El tratamiento debe limitarse a las finalidades informadas y a las obligaciones aplicables.",
        ],
        [
          "Conservación",
          "Los datos se conservan durante el tiempo necesario para las finalidades informadas y los plazos legales o contractuales aplicables. Puedes solicitar supresión cuando sea procedente.",
        ],
        [
          "Tus derechos",
          "Puedes conocer, actualizar y rectificar tus datos, solicitar prueba de autorización, conocer su uso y solicitar la supresión o revocar la autorización cuando proceda. Presenta tu solicitud por PQRS. También puedes acudir a la Superintendencia de Industria y Comercio después de agotar el trámite correspondiente.",
        ],
      ]}
    />
  );
}

export function PlatformData() {
  return (
    <Policy
      title="Política de tratamiento de datos personales"
      sections={[
        [
          "Marco y responsable",
          "Pujando trata datos asociados a la operación de la plataforma bajo la Ley 1581 de 2012 y su reglamentación aplicable. Las solicitudes sobre datos pueden presentarse mediante el canal de PQRS del sitio.",
        ],
        [
          "Autorización",
          "Cuando la ley lo exija, se solicitará autorización previa e informada para las finalidades comunicadas. Puedes abstenerte de proporcionar datos opcionales. No solicitamos datos sensibles para participar en las pujas.",
        ],
        [
          "Procedimiento de consultas",
          "Indica tu nombre, un medio de respuesta y la información que deseas consultar. Se atenderán las consultas dentro de diez días hábiles, prorrogables por cinco días hábiles adicionales con aviso de los motivos.",
        ],
        [
          "Procedimiento de reclamos",
          "Identifica al titular, describe los hechos, aporta los documentos pertinentes e indica un medio de respuesta. El plazo es de quince días hábiles desde el día siguiente a la recepción del reclamo completo, prorrogable por ocho días hábiles adicionales con aviso.",
        ],
        [
          "Protección y vigencia",
          "El acceso a los datos debe limitarse a quienes los necesitan para las finalidades informadas. Esta política se aplicará mientras se realicen tratamientos relacionados con la operación del sitio. Los cambios relevantes se comunicarán por los medios correspondientes.",
        ],
      ]}
    />
  );
}
