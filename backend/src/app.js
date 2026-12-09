const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const healthRoutes = require('./routes/health.routes');
const meRoutes = require('./routes/me.routes');
const rolesRoutes = require('./routes/roles.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const clientesRoutes = require('./routes/clientes.routes');
const productosRoutes = require('./routes/productos.routes');
const inventarioRoutes = require('./routes/inventario.routes');
const pedidosRoutes = require('./routes/pedidos.routes');
const facturasRoutes = require('./routes/facturas.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const { noEncontrado, manejarErrores } = require('./middlewares/errorHandler');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/v1', healthRoutes);
app.use('/api/v1', meRoutes);
app.use('/api/v1', rolesRoutes);
app.use('/api/v1', usuariosRoutes);
app.use('/api/v1', clientesRoutes);
app.use('/api/v1', productosRoutes);
app.use('/api/v1', inventarioRoutes);
app.use('/api/v1', pedidosRoutes);
app.use('/api/v1', facturasRoutes);
app.use('/api/v1', dashboardRoutes);

app.use(noEncontrado);
app.use(manejarErrores);

module.exports = app;
