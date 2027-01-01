const fs = require('fs');
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const socketIo = require('socket.io');
const dotenv = require('dotenv');

// Configuración de Express
const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app); // Crea el servidor HTTP

// Cargar variables de entorno
if (process.env.NODE_ENV === 'production') {
  dotenv.config({ path: '.env.production' });
} else {
  dotenv.config({ path: '.env.development' });
}
if (!process.env.PROJECT_DATABASE && process.env.DB_HOST) {
  process.env.PROJECT_DATABASE = '1';
}

// Configuración de CORS para Express
let corsOptions;
if (process.env.NODE_ENV === 'production') {
  corsOptions = {
    origin: [
      'https://pujando.co',
      'https://www.pujando.co',
      'https://admin.pujando.co',
      'https://www.admin.pujando.co',
      'https://api.pujando.co',
      'https://gavicinmobiliaria.com',
      'https://www.gavicinmobiliaria.com',
      'https://admin.gavicinmobiliaria.com',
      'https://www.admin.gavicinmobiliaria.com',
      'https://gavicinmobiliaria-api.vercel.app',
      'https://www.gavicinmobiliaria-api.vercel.app',
      'https://gavicinmobiliaria-api.vercel.app/api',
      'https://www.gavicinmobiliaria-api.vercel.app/api',
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
    optionsSuccessStatus: 204,
  };
} else {
  corsOptions = {
    origin: [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4173',
      'http://127.0.0.1:4173',
      'http://localhost:4000',
      'http://127.0.0.1:4000',
      'http://192.168.1.77:5173',
      'http://192.168.102.181:5173',
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true, // Para permitir el intercambio de cookies
    optionsSuccessStatus: 204,
  };
}

app.use(cors(corsOptions));

// Middleware para manejar las opciones preflight
app.options('*', cors(corsOptions));

// Configuración de socket.io con CORS
const io = socketIo(server, {
  cors: {
    origin: corsOptions.origin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.set('io', io);
if (process.env.PROJECT_DATABASE === "1") {
  require("./services/workspaceEvents").startExpiryUpdates(io);
  require("./services/boldPaymentSync").startBoldPaymentSync(io);
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'pujando-api' });
});

// Webhook de Bold (requiere raw body antes de express.json())
app.use('/api/payments/bold/webhook', require('./routes/boldWebhook'));
app.use('/api/auctions/bold/webhook', require('./routes/boldWebhook'));
app.use('/api/webhooks/bold', require('./routes/boldWebhook'));

// Configuración de Express para leer y parsear el body
app.use(express.json());

// Configurar Express para servir archivos estáticos
app.use(express.static(path.join(__dirname, 'public')));
if (process.env.UPLOAD_DIR) {
  app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR)));
}
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.resolve('uploads')));

// Definir rutas
app.use('/api/admin/auth', require('./routes/admin'));
app.use('/api/admin/workspace', require('./routes/adminWorkspace'));
app.use('/api/notifications', require('./routes/workspaceNotifications'));
app.use('/api/payment-details', require('./routes/paymentDetails'));
app.use('/api/advisors/auth', require('./routes/advisors'));
app.use('/api/users/auth', require('./routes/auth'));
app.use('/api/invitation', require('./routes/invitations'));
app.use('/api/newsletter', require('./routes/newsletter'));
app.use('/api/uploads', require('./routes/images'));
app.use('/api/images', require('./routes/images'));
app.use('/api/images/server/external', require('./routes/imagesServer'));
app.use('/api/auctions', require('./routes/auctions'));
app.use('/api/testimonials', require('./routes/testimonials'));
app.use('/api/dummy-images', require('./routes/dummyImages'));
app.use('/api/auctions/listings/issues', require('./routes/IssueReports'));
app.use('/api/auctions/listings/likes', require('./routes/likes'));
app.use('/api/auctions/listings', require('./routes/auctionListings'));
app.use('/api/pqrs', require('./routes/pqrs'));
app.use('/api/likes', require('./routes/likes'));
app.use('/api/codes/registration/admin', require('./routes/regCodeAdmin'));
app.use('/api/accounts/recovery', require('./routes/recovery'));
app.use(express.static('uploads'));

// Servir el frontend compilado (dist) si existe
const frontendDistPath = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(path.join(frontendDistPath, 'index.html'))) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('Servidor corriendo!');
  });
}

// Configuración de socket.io
io.on('connection', (socket) => {
  console.log('Cliente conectado');

  // Aquí puedes manejar eventos de WebSocket

  socket.on('disconnect', () => {
    console.log('Cliente desconectado');
  });
});

// Escucha de peticiones en el puerto 8000 (o el que definas en .env)
const port = process.env.PORT || 7000;
server.listen(port, '0.0.0.0',() => {
  console.log(`Servidor iniciado en puerto ${port}`);
});
