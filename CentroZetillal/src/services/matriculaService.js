
// src/services/matriculaService.js
const mongoose = require('mongoose');
const Matricula = require('../models/matricula');
const Grupo = require('../models/grupo');

class MatriculaService {

 
  isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
  }


  async buscarGrupo(idGrupo) {
    const grupoService = require('./gruposService');
    await grupoService.asignarIdsGrupos();

    return await Grupo.findOne({
      ID_GRUPO: Number(idGrupo)
    });
  }

  
  async getCuposOcupados(idGrupo, excluirMatricula = null) {
    const filtro = {
      ID_GRUPO: Number(idGrupo)
    };

    if (excluirMatricula) {
      filtro._id = { $ne: excluirMatricula };
    }

    const resultado = await Matricula.aggregate([
      { $match: filtro },
      {
        $group: {
          _id: null,
          total: { $sum: '$CUPO_ASIGNADO' }
        }
      }
    ]);

    return resultado.length > 0 ? resultado[0].total : 0;
  }

  
  async validarCapacidad(idGrupo, cupos, excluirMatricula = null) {
    const grupo = await this.buscarGrupo(idGrupo);

    if (!grupo) {
      throw new Error('El grupo seleccionado no existe.');
    }

    const cantidad = Number(cupos);

    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error('La cantidad de cupos debe ser un número entero mayor que cero.');
    }

    const ocupados = await this.getCuposOcupados(
      idGrupo,
      excluirMatricula
    );

    const disponibles = grupo.CAPACIDAD - ocupados;

    if (cantidad > disponibles) {
      throw new Error(
        `El grupo ${grupo.NOMBRE} solamente tiene ${disponibles} cupos disponibles.`
      );
    }

    return grupo;
  }

 
  async createMatricula(data) {
    await this.validarCapacidad(
      data.ID_GRUPO,
      data.CUPO_ASIGNADO
    );

    const matricula = new Matricula({
      ID_GRUPO: Number(data.ID_GRUPO),
      CUPO_ASIGNADO: Number(data.CUPO_ASIGNADO),
      FECHA_MATRICULA: data.FECHA_MATRICULA || new Date()
    });

    return await matricula.save();
  }

 
  async getAllMatriculas() {
    return await Matricula.find().sort({ _id: -1 });
  }


  async getMatricula(id) {
    if (!this.isValidId(id)) return null;

    return await Matricula.findById(id);
  }

  
  async updateMatricula(id, data) {
    if (!this.isValidId(id)) return null;

    const matriculaActual = await Matricula.findById(id);

    if (!matriculaActual) return null;

    const idGrupo = data.ID_GRUPO !== undefined
      ? data.ID_GRUPO
      : matriculaActual.ID_GRUPO;

    const cupos = data.CUPO_ASIGNADO !== undefined
      ? data.CUPO_ASIGNADO
      : matriculaActual.CUPO_ASIGNADO;

    await this.validarCapacidad(idGrupo, cupos, id);

    const datosActualizados = {
      ...data,
      ID_GRUPO: Number(idGrupo),
      CUPO_ASIGNADO: Number(cupos)
    };

    return await Matricula.findByIdAndUpdate(id, datosActualizados, {
      new: true,
      runValidators: true
    });
  }


  async deleteMatricula(id) {
    if (!this.isValidId(id)) return null;

    return await Matricula.findByIdAndDelete(id);
  }

 
  async getGrupos() {
    const grupoService = require('./gruposService');
    await grupoService.asignarIdsGrupos();

    const grupos = await Grupo.find().sort({ NOMBRE: 1 });

    const gruposDisponibles = [];

    for (const grupo of grupos) {
      const ocupados = await this.getCuposOcupados(grupo.ID_GRUPO);
      const disponibles = grupo.CAPACIDAD - ocupados;

      gruposDisponibles.push({
        ...grupo.toObject(),
        CUPOS_OCUPADOS: ocupados,
        CUPOS_DISPONIBLES: Math.max(0, disponibles)
      });
    }

    return gruposDisponibles;
  }

}

module.exports = new MatriculaService();
