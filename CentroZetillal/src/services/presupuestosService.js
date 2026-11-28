
// src/services/presupuestosService.js
const mongoose = require('mongoose');
const Presupuesto = require('../models/presupuesto');
const EntidadEstatal = require('../models/entidadEstatal');

class PresupuestosService {


  isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
  }


  validarPresupuesto(data) {
    const tiposPermitidos = [
      'Estatal',
      'Donación',
      'Fondos propios'
    ];

    if (data.MONTO !== undefined) {
      const monto = Number(data.MONTO);

      if (!Number.isFinite(monto) || monto <= 0) {
        throw new Error('El monto debe ser un número mayor que cero.');
      }

      data.MONTO = monto;
    }

    if (
      data.TIPO_FONDO !== undefined &&
      !tiposPermitidos.includes(data.TIPO_FONDO)
    ) {
      throw new Error(
        'El tipo de fondo debe ser Estatal, Donación o Fondos propios.'
      );
    }

    return data;
  }


  async createPresupuesto(data) {
    const datos = this.validarPresupuesto({ ...data });

    const presupuesto = new Presupuesto({
      ...datos,
      FECHA: datos.FECHA || new Date()
    });

    return await presupuesto.save();
  }

 
  async getAllPresupuestos() {
    return await Presupuesto.find().sort({ _id: -1 });
  }


  async getPresupuesto(id) {
    if (!this.isValidId(id)) return null;

    return await Presupuesto.findById(id);
  }

 
  async updatePresupuesto(id, data) {
    if (!this.isValidId(id)) return null;

    const datosActualizados = this.validarPresupuesto({ ...data });

    return await Presupuesto.findByIdAndUpdate(id, datosActualizados, {
      new: true,
      runValidators: true
    });
  }

  async deletePresupuesto(id) {
    if (!this.isValidId(id)) return null;

    return await Presupuesto.findByIdAndDelete(id);
  }

  
  async getEntidades() {
    return await EntidadEstatal.find().sort({ NOMBRE: 1 });
  }

}

module.exports = new PresupuestosService();
