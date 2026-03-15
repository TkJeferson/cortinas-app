const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb } = require('./db/schema');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/clients',      require('./routes/clients'));
app.use('/api/employees',    require('./routes/employees'));
app.use('/api/curtain-types',require('./routes/curtainTypes'));
app.use('/api/orders',       require('./routes/orders'));
app.use('/api/reports',      require('./routes/reports'));

// Serve frontend (produção)
const frontendBuild = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendBuild));
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendBuild, 'index.html'));
});

// Inicia somente após o banco estar pronto (sql.js é assíncrono)
initDb()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      const { networkInterfaces } = require('os');
      const nets = networkInterfaces();
      let localIP = 'localhost';
      for (const iface of Object.values(nets)) {
        for (const net of iface) {
          if (net.family === 'IPv4' && !net.internal) { localIP = net.address; break; }
        }
      }
      console.log(`\n🧵 Cortinas App rodando!`);
      console.log(`   Local:   http://localhost:${PORT}`);
      console.log(`   Rede:    http://${localIP}:${PORT}`);
      console.log(`📧 Admin: admin@cortinas.com | Senha: admin123\n`);
    });
  })
  .catch(err => {
    console.error('❌ Erro ao inicializar banco de dados:', err);
    process.exit(1);
  });
