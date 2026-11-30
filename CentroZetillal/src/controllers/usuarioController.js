const usuarioService = require('../services/usuarioService');

class UsuarioController {

  async createUsuario(req, res) {
    try {
      const usuario = await usuarioService.createUsuario(req.body);
      res.status(201).json(usuario);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getAllUsuarios(req, res) {
    try {
      const usuarios = await usuarioService.getAllUsuarios();
      res.json(usuarios);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getUsuario(req, res) {
    try {
      const usuario = await usuarioService.getUsuario(req.params.username);

      if (!usuario.length) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      res.json(usuario);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async updateUsuarios(req, res) {
    try {
      const usuario = await usuarioService.updateUsuarios(req.params.id, req.body);

      if (!usuario) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      res.json(usuario);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async deleteUsuarios(req, res) {
    try {
      const usuario = await usuarioService.deleteUsuarios(req.params.id);

      if (!usuario) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }

      res.json({ message: 'Usuario eliminado correctamente' });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async asignarRol(req, res) {
    try {
      const usuario = await usuarioService.asignarRol(req.params.username, req.body.DESCRIPCION);

      if (!usuario) {
        return res.status(404).json({ error: 'Usuario o rol no encontrado' });
      }

      res.json(usuario);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getUsuariosPorRol(req, res) {
    try {
      const usuarios = await usuarioService.getUsuariosPorRol(req.params.descripcion);

      if (!usuarios.length) {
        return res.status(404).json({ error: 'No se encontraron usuarios con el rol indicado' });
      }

      res.json(usuarios);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new UsuarioController();