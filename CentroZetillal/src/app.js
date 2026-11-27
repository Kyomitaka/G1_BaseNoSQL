// src/app.js
const express = require('express');
const bodyParser = require('body-parser');
const path = require("path");
const connectDB = require('./config/db');
const itemRoutes = require('./routes/itemRoutes');
const gastosRoutes = require('./routes/gastosRoutes');
 
const app = express();
 
// Conectar a la base de datos
connectDB();
 
// Middleware
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
 
// Rutas
app.use('/api', itemRoutes);
app.use('/api', gastosRoutes);

// Inicio
app.get('/inicio', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'inicio.html'));
});

// Actividades
app.get('/actividades', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'actividades', 'actividades.html'));
});

app.get('/actividades/nueva', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'actividades', 'nueva_actividad.html'));
});

app.get('/actividades/:id/eliminar', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'actividades', 'eliminar_actividad.html'));
});

// Gastos
app.get('/gastos', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'gastos', 'gastos.html'));
});

app.get('/gastos/nuevo_gasto', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'gastos', 'nuevo_gasto.html'));
});
 
const PORT = process.env.PORT || 5000; //Para mac puede presetar problemas este punto.
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));