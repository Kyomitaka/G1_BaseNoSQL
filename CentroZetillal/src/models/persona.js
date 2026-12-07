const mongoose = require('mongoose');

const personaSchema = new mongoose.Schema({
  IDENTIFICACION: String,
  TIPO_IDENTIFICACION: String,
  NOMBRE: String,
  PRIMER_APELLIDO: String,
  SEGUNDO_APELLIDO: String,
  FECHA_NACIMIENTO: Date,
  CORREO: String,
  SEXO: String,
  TIPO_SANGRE: String,
  NACIONALIDAD: String
}, { collection: 'Persona', strict: false });

module.exports = mongoose.model('Persona', personaSchema);