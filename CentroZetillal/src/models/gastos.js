// src/models/gastos.js
const mongoose = require('mongoose');

const gastosSchema = new mongoose.Schema({
  DESCRIPCION: String,
  MONTO: Number,
  FECHA: Date
}, { collection: 'Gastos' });

module.exports = mongoose.model('Gastos', gastosSchema);