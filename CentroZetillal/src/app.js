// src/app.js
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const connectDB = require('./config/db');

const itemRoutes = require('./routes/itemRoutes');
const gastosRoutes = require('./routes/gastosRoutes');
const presupuestosRoutes = require('./routes/presupuestosRoutes');
const gruposRoutes = require('./routes/gruposRoutes');
const matriculaRoutes = require('./routes/matriculaRoutes');
const asistenciaRoutes = require('./routes/asistenciaRoutes');
const usuarioRoutes = require('./routes/usuarioRoutes');
const entidadEstatalRoutes = require('./routes/entidadEstatalRoutes');
const expedientePersonalRoutes = require('./routes/expedientePersonalRoutes');
const expedienteNinoRoutes = require('./routes/expedienteNinoRoutes');
const comunicacionRoutes = require('./routes/comunicacionRoutes');

const app = express();
connectDB();

app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', itemRoutes);
app.use('/api', gastosRoutes);
app.use('/api', presupuestosRoutes);
app.use('/api', gruposRoutes);
app.use('/api', matriculaRoutes);
app.use('/api', asistenciaRoutes);
app.use('/api', usuarioRoutes);
app.use('/api', entidadEstatalRoutes);
app.use('/api', expedientePersonalRoutes);
app.use('/api/expediente-nino', expedienteNinoRoutes);
app.use('/api/comunicaciones', comunicacionRoutes);

app.get('/', (req, res) => res.redirect('/inicio'));

app.get('/inicio', (req, res) => res.sendFile(path.join(__dirname, 'views', 'inicio.html')));
app.get('/actividades', (req, res) => res.sendFile(path.join(__dirname, 'views', 'actividades', 'actividades.html')));
app.get('/actividades/nueva', (req, res) => res.sendFile(path.join(__dirname, 'views', 'actividades', 'nueva_actividad.html')));
app.get('/actividades/:id/eliminar', (req, res) => res.sendFile(path.join(__dirname, 'views', 'actividades', 'eliminar_actividad.html')));
app.get('/gastos', (req, res) => res.sendFile(path.join(__dirname, 'views', 'gastos', 'gastos.html')));
app.get('/gastos/nuevo_gasto', (req, res) => res.sendFile(path.join(__dirname, 'views', 'gastos', 'nuevo_gasto.html')));

app.get('/presupuestos', (req, res) => res.sendFile(path.join(__dirname, 'views', 'presupuestos', 'presupuestos.html')));
app.get('/grupos', (req, res) => res.sendFile(path.join(__dirname, 'views', 'grupos', 'grupos.html')));
app.get('/matricula', (req, res) => res.sendFile(path.join(__dirname, 'views', 'matricula', 'matricula.html')));
app.get('/expediente-personal', (req, res) => res.sendFile(path.join(__dirname, 'views', 'expedientePersonal.html')));
app.get('/expediente-nino', (req, res) =>res.sendFile(path.join(__dirname, 'views', 'expedienteNino.html')));
app.get('/comunicaciones', (req, res) => {res.sendFile(path.join(__dirname, 'views', 'comunicaciones.html'));});
app.get('/asistencia', (req, res) => res.sendFile(path.join(__dirname, 'views', 'asistencia', 'asistencia.html')));
app.get('/asistencia/nueva', (req, res) => res.sendFile(path.join(__dirname, 'views', 'asistencia', 'nueva_asistencia.html')));

app.get('/usuario', (req, res) => res.sendFile(path.join(__dirname, 'views', 'usuario', 'usuario.html')));
app.get('/usuario/nuevo', (req, res) => res.sendFile(path.join(__dirname, 'views', 'usuario', 'nuevo_usuario.html')));

app.get('/entidadEstatal', (req, res) => res.sendFile(path.join(__dirname, 'views', 'entidadEstatal', 'entidadEstatal.html')));
app.get('/entidadEstatal/nuevo', (req, res) => res.sendFile(path.join(__dirname, 'views', 'entidadEstatal', 'nueva_entidadEstatal.html')));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
