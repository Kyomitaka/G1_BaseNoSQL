(function () {
    'use strict';

    const API = '/api/matricula';
    const API_GRUPOS = '/api/matricula/grupos-disponibles';
    const API_NINOS = '/api/expediente-nino';

    const $ = id => document.getElementById(id);

    let registros = [];
    let grupos = [];
    let ninos = [];
    let pagina = 1;
    let idPorEliminar = null;

    const svgEditar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    const svgEliminar = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

    const esc = valor => String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[caracter]));

    /* ─── Alertas y modales (mismo comportamiento que usuarios) ─── */

    function mostrarAlerta(tipo, texto) {
        $('alertSuccess').style.display = 'none';
        $('alertError').style.display = 'none';

        const sufijo = tipo === 'success' ? 'Success' : 'Error';

        $('msg' + sufijo).textContent = texto;
        $('alert' + sufijo).style.display = 'flex';
    }

    function modal(id, abrir) {
        const el = $(id);

        el.style.display = abrir ? 'flex' : 'none';
        el.setAttribute('aria-hidden', String(!abrir));
    }

    function boton(texto, clase, fn) {
        const b = document.createElement('button');

        b.type = 'button';
        b.className = clase;
        b.textContent = texto;
        b.addEventListener('click', fn);

        return b;
    }

    function obtenerArray(resultado) {
        if (Array.isArray(resultado)) return resultado;
        if (resultado && Array.isArray(resultado.data)) return resultado.data;
        return [];
    }

    /* ─── Carga de datos ─── */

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

    /* ─── Render de tabla con paginación ─── */

    function pintar() {
        const busqueda = $('buscar').value.trim().toLowerCase();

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

        const size = Number($('perPageSelect').value);
        const paginas = Math.max(1, Math.ceil(filtrados.length / size));

        pagina = Math.min(pagina, paginas);

        const inicio = (pagina - 1) * size;
        const visibles = filtrados.slice(inicio, inicio + size);

        $('tablaBody').innerHTML = visibles.length
            ? visibles.map(matricula => `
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

                    <td class="actions-cell">
                        <button class="btn-action btn-edit" type="button" title="Editar"
                            aria-label="Editar" data-edit="${esc(matricula._id)}">
                            ${svgEditar}
                        </button>

                        <button class="btn-action btn-cancelar" type="button" title="Eliminar"
                            aria-label="Eliminar" data-delete="${esc(matricula._id)}">
                            ${svgEliminar}
                        </button>
                    </td>
                </tr>
            `).join('')
            : `
                <tr>
                    <td colspan="5">
                        <div class="empty-state">
                            <p>No se encontraron registros.</p>
                        </div>
                    </td>
                </tr>
            `;

        $('paginationInfo').textContent = filtrados.length
            ? `Mostrando ${inicio + 1}–${Math.min(inicio + size, filtrados.length)} de ${filtrados.length}`
            : '0 registros';

        const btns = $('paginationBtns');
        btns.innerHTML = '';

        const prev = boton('‹', 'page-btn', () => { pagina--; pintar(); });
        prev.disabled = pagina === 1;
        btns.appendChild(prev);

        btns.appendChild(boton(String(pagina), 'page-btn active', () => {}));

        const next = boton('›', 'page-btn', () => { pagina++; pintar(); });
        next.disabled = pagina === paginas;
        btns.appendChild(next);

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
            mostrarAlerta('error', 'No se pudieron cargar las matrículas: ' + error.message);
        }
    }

    /* ─── Modal nueva / editar ─── */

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

        modal('modal', true);
    }

    $('btnNuevo').addEventListener('click', async () => {
        try {
            await abrir();
        } catch (error) {
            mostrarAlerta('error', error.message);
        }
    });

    $('btnRecargar').addEventListener('click', cargar);

    $('buscar').addEventListener('input', () => {
        pagina = 1;
        pintar();
    });

    $('perPageSelect').addEventListener('change', () => {
        pagina = 1;
        pintar();
    });

    /* Cierre de modales: botones, clic fuera y Escape */

    document.querySelectorAll('[data-close]').forEach(b => {
        b.addEventListener('click', () => modal(b.dataset.close, false));
    });

    document.querySelectorAll('.modal-backdrop').forEach(m => {
        m.addEventListener('click', evento => {
            if (evento.target === m) modal(m.id, false);
        });
    });

    document.addEventListener('keydown', evento => {
        if (evento.key === 'Escape') {
            document.querySelectorAll('.modal-backdrop').forEach(m => modal(m.id, false));
        }
    });

    /* Acciones de la tabla */

    $('tablaBody').addEventListener('click', async evento => {
        const btn = evento.target.closest('button');

        if (!btn) return;

        const idEditar = btn.dataset.edit;
        const idEliminar = btn.dataset.delete;

        if (idEditar) {
            const matricula = registros.find(
                x => String(x._id) === idEditar
            );

            if (matricula) {
                try {
                    await abrir(matricula);
                } catch (error) {
                    mostrarAlerta('error', error.message);
                }
            }
        }

        if (idEliminar) {
            const matricula = registros.find(
                x => String(x._id) === idEliminar
            );

            $('deleteName').textContent = matricula
                ? `${nombreNino(matricula)} — ${nombreGrupo(matricula.ID_GRUPO)}`
                : '';

            idPorEliminar = idEliminar;
            modal('modalDelete', true);
        }
    });

    /* Eliminar */

    $('formDelete').addEventListener('submit', async evento => {
        evento.preventDefault();

        const idEliminar = idPorEliminar;

        modal('modalDelete', false);

        try {
            const respuesta = await fetch(`${API}/${idEliminar}`, {
                method: 'DELETE'
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(datos.error || datos.message || 'No se pudo eliminar.');
            }

            mostrarAlerta('success', 'Matrícula eliminada correctamente.');

            await cargar();

        } catch (error) {
            mostrarAlerta('error', error.message);
        }
    });

    /* Guardar (crear / editar) */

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

            modal('modal', false);

            mostrarAlerta('success', id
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