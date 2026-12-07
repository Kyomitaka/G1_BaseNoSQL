// src/services/personaService.js
const mongoose = require('mongoose');
const Persona = require('../models/persona');

class PersonaService {
  isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
  }

  async createPersona(data) {
    const persona = new Persona(data);
    return await persona.save();
  }

  async getAllPersonas() {
    return await Persona.find().sort({ _id: -1 });
  }

  async getPersona(id) {
    if (!this.isValidId(id)) return null;
    return await Persona.findById(id);
  }

  async updatePersona(id, data) {
    if (!this.isValidId(id)) return null;
    return await Persona.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true
    });
  }

  async deletePersona(id) {
    if (!this.isValidId(id)) return null;
    return await Persona.findByIdAndDelete(id);
  }
}

module.exports = new PersonaService();