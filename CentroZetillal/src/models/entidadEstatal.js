const mongoose = require('mongoose');


const entidadEstatalSchema = new mongoose.Schema({
  NOMBRE: String,
  TELEFONO: String,
  CORREO_INSTITUCIONAL: String,
  REPRESENTANTE: String
}, { collection: 'Entidad_Estatal' });

module.exports = mongoose.model('EntidadEstatal', entidadEstatalSchema);