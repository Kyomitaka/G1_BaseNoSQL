
(function () {
    'use strict';

    const API = '/api/matricula';
    const API_GRUPOS = '/api/matricula/grupos-disponibles';
    const API_NINOS = '/api/expediente-nino';

    const $ = id => document.getElementById(id);

    let registros = [];
    let grupos = [];
    let ninos = [];

    const esc = valor => String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[caracter]));

    function msg(texto, error = false) {
        $('mensaje').textContent = texto;
        $('mensaje').style.color = error ? '#b91c1c' : '#166534';
    }

    function obtenerArray(resultado) {
        if (Array.isArray(resultado)) return resultado;
        if (resultado && Array.isArray(resultado.data)) return resultado.data;
        return [];
    }

    async function cargarGrupos(idGrupoActual = null) {
        const respuesta = await fetch(API_GRUPOS);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los grupos.');
        }

        grupos = obtenerArray(await respuesta.json());

        $('grupo').innerHTML =
            '<option value="">Seleccione un grupo</option>' +
            grupos.map(grupo => {
                const disponibles = Number(grupo.CUPOS_DISPONIBLES ?? 0);
                const esActual = Number(grupo.ID_GRUPO) === Number(idGrupoActual);
                const deshabilitado = disponibles < 1 && !esActual;

                return `
                    <option value="${esc(grupo.ID_GRUPO)}"
                        ${deshabilitado ? 'disabled' : ''}>
                        ${esc(grupo.NOMBRE)} -
                        ${disponibles} cupos disponibles
                    </option>
                `;
            }).join('');
    }

    async function cargarNinos(idNinoActual = null) {
        const respuesta = await fetch(API_NINOS);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los expedientes de los niños.');
        }

        const resultado = await respuesta.json();

        if (resultado.success === false) {
            throw new Error(resultado.message || 'Error al consultar los niños.');
        }

        ninos = obtenerArray(resultado);

        const matriculados = registros
            .filter(m => m.ID_EXPEDIENTE_NINO)
            .filter(m => String(m.ID_EXPEDIENTE_NINO) !== String(idNinoActual))
            .map(m => String(m.ID_EXPEDIENTE_NINO));

        const disponibles = ninos.filter(nino =>
            !matriculados.includes(String(nino._id))
        );

        $('nino').innerHTML =
            '<option value="">Seleccione un niño</option>' +
            disponibles.map(nino => {
                const persona = nino.PERSONA || {};

                const nombre = [
                    persona.NOMBRE,
                    persona.PRIMER_APELLIDO,
                    persona.SEGUNDO_APELLIDO
                ].filter(Boolean).join(' ');

                return `
                    <option value="${esc(nino._id)}">
                        ${esc(nombre || 'Nombre no disponible')}
                        - ${esc(nino.IDENTIFICACION)}
                    </option>
                `;
            }).join('');

        if (disponibles.length === 0) {
            $('nino').innerHTML =
                '<option value="">No hay niños disponibles</option>';
        }
    }

    function nombreGrupo(id) {
        const grupo = grupos.find(
            x => Number(x.ID_GRUPO) === Number(id)
        );

        return grupo ? grupo.NOMBRE : 'Grupo no encontrado';
    }

    function nombreNino(matricula) {
        const persona = matricula.NINO?.PERSONA;

        if (!persona) return 'No registrada';

        const nombre = [
            persona.NOMBRE,
            persona.PRIMER_APELLIDO,
            persona.SEGUNDO_APELLIDO
        ].filter(Boolean).join(' ');

        return nombre || 'No registrada';
    }

    function pintar() {
        const busqueda = $('buscar').value.toLowerCase();

        const filtrados = registros.filter(matricula => {
            const nombre = nombreNino(matricula).toLowerCase();
            const identificacion = String(
                matricula.IDENTIFICACION || ''
            ).toLowerCase();

            return (
                nombre.includes(busqueda) ||
                identificacion.includes(busqueda) ||
                nombreGrupo(matricula.ID_GRUPO).toLowerCase().includes(busqueda)
            );
        });

        $('tablaBody').innerHTML = filtrados.length
            ? filtrados.map(matricula => `
                <tr>
                    <td>${esc(nombreGrupo(matricula.ID_GRUPO))}</td>

                    <td>
                        ${esc(nombreNino(matricula))}
                        <br>
                        ${esc(matricula.IDENTIFICACION || '')}
                    </td>

                    <td>
                        ${matricula.FECHA_MATRICULA
                            ? new Date(matricula.FECHA_MATRICULA)
                                .toLocaleDateString('es-CR')
                            : '—'}
                    </td>

                    <td>${esc(matricula.CUPO_ASIGNADO ?? 1)}</td>

                    <td>
                        <button class="small" type="button"
                            data-edit="${esc(matricula._id)}">
                            Editar
                        </button>

                        <button class="small btn-cancelar" type="button"
                            data-delete="${esc(matricula._id)}">
                            Eliminar
                        </button>
                    </td>
                </tr>
            `).join('')
            : `
                <tr>
                    <td colspan="5">
                        <div class="empty-state">
                            <p>No hay matrículas registradas.</p>
                        </div>
                    </td>
                </tr>
            `;

        $('statTotal').textContent = registros.length;

        $('statCupos').textContent = registros.reduce(
            (total, matricula) =>
                total + Number(matricula.CUPO_ASIGNADO || 1),
            0
        );

        $('statGrupos').textContent = grupos.length;
    }

    async function cargar() {
        try {
            const respuesta = await fetch(API);

            if (!respuesta.ok) {
                throw new Error(`HTTP ${respuesta.status}`);
            }

            registros = obtenerArray(await respuesta.json());

            await cargarGrupos();

            pintar();

        } catch (error) {
            msg('No se pudieron cargar las matrículas: ' + error.message, true);
        }
    }

    async function abrir(matricula = null) {
        $('formRegistro').reset();

        $('registroId').value = matricula ? matricula._id : '';

        $('modalTitulo').textContent = matricula
            ? 'Editar matrícula'
            : 'Nueva matrícula';

        $('errorFormulario').textContent = '';

        await cargarGrupos(matricula?.ID_GRUPO);

        await cargarNinos(matricula?.ID_EXPEDIENTE_NINO);

        if (matricula) {
            $('grupo').value = String(matricula.ID_GRUPO);

            if (matricula.ID_EXPEDIENTE_NINO) {
                $('nino').value = String(matricula.ID_EXPEDIENTE_NINO);
            }

            $('fechaMatricula').value = matricula.FECHA_MATRICULA
                ? String(matricula.FECHA_MATRICULA).substring(0, 10)
                : '';
        } else {
            const hoy = new Date();

            $('fechaMatricula').value = [
                hoy.getFullYear(),
                String(hoy.getMonth() + 1).padStart(2, '0'),
                String(hoy.getDate()).padStart(2, '0')
            ].join('-');
        }

        $('modal').classList.add('open');
        $('modal').setAttribute('aria-hidden', 'false');
    }

    function cerrar() {
        $('modal').classList.remove('open');
        $('modal').setAttribute('aria-hidden', 'true');
    }

    $('btnNuevo').addEventListener('click', async () => {
        try {
            await abrir();
        } catch (error) {
            msg(error.message, true);
        }
    });

    $('btnRecargar').addEventListener('click', cargar);

    $('buscar').addEventListener('input', pintar);

    $('cerrarModal').addEventListener('click', cerrar);

    $('cancelar').addEventListener('click', cerrar);

    $('modal').addEventListener('click', evento => {
        if (evento.target === $('modal')) cerrar();
    });

    $('tablaBody').addEventListener('click', async evento => {
        const boton = evento.target.closest('button');

        if (!boton) return;

        const idEditar = boton.dataset.edit;
        const idEliminar = boton.dataset.delete;

        if (idEditar) {
            const matricula = registros.find(
                x => String(x._id) === idEditar
            );

            if (matricula) {
                try {
                    await abrir(matricula);
                } catch (error) {
                    msg(error.message, true);
                }
            }
        }

        if (idEliminar && confirm('¿Deseas eliminar esta matrícula?')) {
            try {
                const respuesta = await fetch(`${API}/${idEliminar}`, {
                    method: 'DELETE'
                });

                const datos = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(datos.error || datos.message || 'No se pudo eliminar.');
                }

                msg('Matrícula eliminada correctamente.');

                await cargar();

            } catch (error) {
                msg(error.message, true);
            }
        }
    });

    $('formRegistro').addEventListener('submit', async evento => {
        evento.preventDefault();

        const id = $('registroId').value;

        const data = {
            ID_EXPEDIENTE_NINO: $('nino').value,
            ID_GRUPO: Number($('grupo').value),
            FECHA_MATRICULA: $('fechaMatricula').value
        };

        if (!data.ID_EXPEDIENTE_NINO || !data.ID_GRUPO || !data.FECHA_MATRICULA) {
            $('errorFormulario').textContent =
                'Selecciona un niño, un grupo y una fecha de matrícula.';

            return;
        }

        try {
            const respuesta = await fetch(
                id ? `${API}/${id}` : API,
                {
                    method: id ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.error || datos.message || 'No se pudo guardar la matrícula.'
                );
            }

            cerrar();

            msg(id
                ? 'Matrícula actualizada correctamente.'
                : 'Matrícula registrada correctamente.'
            );

            await cargar();

        } catch (error) {
            $('errorFormulario').textContent = error.message;
        }
    });

    cargar();

})();
