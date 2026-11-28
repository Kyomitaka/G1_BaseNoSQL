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

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
