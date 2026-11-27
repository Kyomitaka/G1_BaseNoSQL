// src/services/gastosService.js
const mongoose = require('mongoose');
const Gastos = require('../models/gastos');

class GastosService {
  isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
  }

  async createGastos(data) {
    const gasto = new Gastos(data);
    return await gasto.save();
  }

  async getAllGastos() {
    return await Gastos.find().sort({ _id: -1 });
  }

  async getGastos(id) {
    if (!this.isValidId(id)) return null;
    return await Gastos.findById(id);
  }

  async updateGastos(id, data) {
    if (!this.isValidId(id)) return null;
    return await Gastos.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true
    });
  }

  async deleteGastos(id) {
    if (!this.isValidId(id)) return null;
    return await Gastos.findByIdAndDelete(id);
  }
}

module.exports = new GastosService();