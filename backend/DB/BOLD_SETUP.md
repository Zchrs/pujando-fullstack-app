# Botón de pagos Bold

Configura las siguientes variables en el entorno del backend (`.env.development` o `.env.production` según corresponda):

```dotenv
BOLD_IDENTITY_KEY=
BOLD_SECRET_KEY=
```

Obtén las llaves del comercio en Bold. Reinicia el backend después de configurarlas. Sin ambas llaves se mantiene el flujo Bre-B existente.

El botón utiliza el total de la reserva generado por el servidor. Después del pago, el comprador envía la orden a revisión. El administrador debe comprobar la transacción en Bold antes de aprobarla en Finanzas. Esta integración aún no realiza confirmación automática mediante webhook.

La reserva conserva su plazo actual de 2 minutos para usuarios y 5 para invitados. Si el pago termina después del vencimiento, requiere conciliación manual con Bold. Para producción conviene definir una política de vencimiento y conciliación antes de recibir pagos reales.

Documentación oficial: https://developers.bold.co/pagos-en-linea/boton-de-pagos/integracion-manual/integracion-manual
