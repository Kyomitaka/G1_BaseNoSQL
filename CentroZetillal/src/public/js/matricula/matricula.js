
(function () {
    'use strict';

    const API = '/api/matricula';
    const API_GRUPOS = '/api/matricula/grupos-disponibles';
    const $ = id => document.getElementById(id);

    let registros = [];
    let grupos = [];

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

    async function cargarGrupos() {
        const respuesta = await fetch(API_GRUPOS);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los grupos disponibles.');
        }

        grupos = await respuesta.json();

        $('grupo').innerHTML =
            '<option value="">Seleccione un grupo</option>' +
            grupos.map(grupo => `
                <option value="${esc(grupo.ID_GRUPO)}">
                    ${esc(grupo.NOMBRE)} - ${esc(
                        grupo.CUPOS_DISPONIBLES ?? grupo.CAPACIDAD
                    )} cupos disponibles
                </option>
            `).join('');
    }

    function nombreGrupo(id) {
        const grupo = grupos.find(
            x => Number(x.ID_GRUPO) === Number(id)
        );

        return grupo ? grupo.NOMBRE : 'Grupo no encontrado';
    }

    function pintar() {
        const busqueda = $('buscar').value.toLowerCase();

        const filtrados = registros.filter(matricula =>
            nombreGrupo(matricula.ID_GRUPO).toLowerCase().includes(busqueda) ||
            String(matricula._id).toLowerCase().includes(busqueda)
        );

        $('tablaBody').innerHTML = filtrados.length
            ? filtrados.map(matricula => `
                <tr>
                    <td>${esc(nombreGrupo(matricula.ID_GRUPO))}</td>

                    <td>No registrada</td>

                    <td>
                        ${matricula.FECHA_MATRICULA
                            ? new Date(matricula.FECHA_MATRICULA).toLocaleDateString('es-CR')
                            : '—'}
                    </td>

                    <td>${esc(matricula.CUPO_ASIGNADO)}</td>

                    <td>
                        <button
                            class="small"
                            type="button"
                            data-edit="${esc(matricula._id)}">
                            Editar
                        </button>

                        <button
                            class="small btn-cancelar"
                            type="button"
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
                total + Number(matricula.CUPO_ASIGNADO || 0),
            0
        );

        $('statGrupos').textContent = grupos.length;
    }

    async function cargar() {
        try {
            await cargarGrupos();

            const respuesta = await fetch(API);

            if (!respuesta.ok) {
                throw new Error(`HTTP ${respuesta.status}`);
            }

            registros = await respuesta.json();

            pintar();

        } catch (error) {
            msg('No se pudieron cargar las matrículas: ' + error.message, true);
        }
    }

    function abrir(matricula = null) {
        $('formRegistro').reset();

        $('registroId').value = matricula ? matricula._id : '';

        $('modalTitulo').textContent = matricula
            ? 'Editar matrícula'
            : 'Nueva matrícula';

        $('errorFormulario').textContent = '';

        $('cuposAsignados').value = matricula
            ? matricula.CUPO_ASIGNADO
            : 1;

        if (matricula) {
            $('grupo').value = String(matricula.ID_GRUPO);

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
            await cargarGrupos();
            abrir();
        } catch (error) {
            msg(error.message, true);
        }
    });

    $('btnRecargar').addEventListener('click', cargar);

    $('buscar').addEventListener('input', pintar);

    $('cerrarModal').addEventListener('click', cerrar);

    $('cancelar').addEventListener('click', cerrar);

    $('modal').addEventListener('click', evento => {
        if (evento.target === $('modal')) {
            cerrar();
        }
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

            if (matricula) abrir(matricula);
        }

        if (idEliminar && confirm('¿Deseas eliminar esta matrícula?')) {
            try {
                const respuesta = await fetch(`${API}/${idEliminar}`, {
                    method: 'DELETE'
                });

                const datos = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(datos.error || 'No se pudo eliminar.');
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
            ID_GRUPO: Number($('grupo').value),
            CUPO_ASIGNADO: Number($('cuposAsignados').value),
            FECHA_MATRICULA: $('fechaMatricula').value
        };

        if (
            !data.ID_GRUPO ||
            !Number.isInteger(data.CUPO_ASIGNADO) ||
            data.CUPO_ASIGNADO <= 0 ||
            !data.FECHA_MATRICULA
        ) {
            $('errorFormulario').textContent =
                'Completa los campos correctamente.';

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
                throw new Error(datos.error || 'No se pudo guardar la matrícula.');
            }

            cerrar();

            msg(
                id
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
