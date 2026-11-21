// src/models/item.js
const mongoose = require('mongoose');

const actividadSchema = new mongoose.Schema({
  NOMBRE: String,
  DESCRIPCION: String,
  FECHA: Date,
  HORA: String,
  TEMA: String,
  LUGAR: String,
  OBJETIVOS: String,
  MATERIALES: String
}, { collection: 'Actividades' });

module.exports = mongoose.model('Actividad', actividadSchema);