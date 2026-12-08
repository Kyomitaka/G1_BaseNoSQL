(function () {
    'use strict';

    const API = '/api/grupos';
    const $ = id => document.getElementById(id);

    let registros = [];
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

    /* ─── Cálculo de cupos ─── */

    function cuposOcupados(grupo) {
        return Number(grupo.CUPOS_OCUPADOS ?? grupo.MATRICULADOS ?? 0);
    }

    function cuposDisponibles(grupo) {
        return Number(
            grupo.CUPOS_DISPONIBLES ??
            Math.max(0, grupo.CAPACIDAD - cuposOcupados(grupo))
        );
    }

    /* ─── Render de tabla con paginación ─── */

    function pintar() {
        const busqueda = $('buscar').value.trim().toLowerCase();

        const filtrados = registros.filter(grupo =>
            String(grupo.NOMBRE || '').toLowerCase().includes(busqueda)
        );

        const size = Number($('perPageSelect').value);
        const paginas = Math.max(1, Math.ceil(filtrados.length / size));

        pagina = Math.min(pagina, paginas);

        const inicio = (pagina - 1) * size;
        const visibles = filtrados.slice(inicio, inicio + size);

        $('tablaBody').innerHTML = visibles.length
            ? visibles.map(grupo => `
                <tr>
                    <td>${esc(grupo.NOMBRE)}</td>

                    <td>
                        ${esc(grupo.EDAD_MINIMA)} -
                        ${esc(grupo.EDAD_MAXIMA)} años
                    </td>

                    <td>${esc(grupo.CAPACIDAD)}</td>

                    <td>${cuposOcupados(grupo)}</td>

                    <td>${cuposDisponibles(grupo)}</td>

                    <td class="actions-cell">
                        <button class="btn-action btn-edit" type="button" title="Editar"
                            aria-label="Editar" data-edit="${esc(grupo._id)}">
                            ${svgEditar}
                        </button>

                        <button class="btn-action btn-cancelar" type="button" title="Eliminar"
                            aria-label="Eliminar" data-delete="${esc(grupo._id)}">
                            ${svgEliminar}
                        </button>
                    </td>
                </tr>
            `).join('')
            : `
                <tr>
                    <td colspan="6">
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

        // Estadísticas
        $('statTotal').textContent = registros.length;

        $('statOcupados').textContent = registros.reduce(
            (total, grupo) => total + cuposOcupados(grupo),
            0
        );

        $('statDisponibles').textContent = registros.reduce(
            (total, grupo) => total + cuposDisponibles(grupo),
            0
        );
    }

    async function cargar() {
        try {
            const respuesta = await fetch(API);

            if (!respuesta.ok) {
                throw new Error(`HTTP ${respuesta.status}`);
            }

            registros = await respuesta.json();

            pintar();

        } catch (error) {
            mostrarAlerta('error', 'No se pudieron cargar los grupos: ' + error.message);
        }
    }

    /* ─── Modal nuevo / editar ─── */

    function abrir(grupo = null) {
        $('formRegistro').reset();

        $('registroId').value = grupo ? grupo._id : '';

        $('modalTitulo').textContent = grupo
            ? 'Editar grupo'
            : 'Nuevo grupo';

        $('errorFormulario').textContent = '';

        if (grupo) {
            $('nombre').value = grupo.NOMBRE || '';
            $('edadMinima').value = grupo.EDAD_MINIMA ?? '';
            $('edadMaxima').value = grupo.EDAD_MAXIMA ?? '';
            $('capacidad').value = grupo.CAPACIDAD ?? '';
        }

        modal('modal', true);
    }

    $('btnNuevo').addEventListener('click', () => abrir());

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

    $('tablaBody').addEventListener('click', evento => {
        const btn = evento.target.closest('button');

        if (!btn) return;

        const idEditar = btn.dataset.edit;
        const idEliminar = btn.dataset.delete;

        if (idEditar) {
            const grupo = registros.find(
                x => String(x._id) === idEditar
            );

            if (grupo) abrir(grupo);
        }

        if (idEliminar) {
            const grupo = registros.find(
                x => String(x._id) === idEliminar
            );

            $('deleteName').textContent = grupo ? grupo.NOMBRE : '';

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
                throw new Error(datos.error || 'No se pudo eliminar el grupo.');
            }

            mostrarAlerta('success', 'Grupo eliminado correctamente.');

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
            NOMBRE: $('nombre').value.trim(),
            EDAD_MINIMA: Number($('edadMinima').value),
            EDAD_MAXIMA: Number($('edadMaxima').value),
            CAPACIDAD: Number($('capacidad').value)
        };

        if (
            !data.NOMBRE ||
            !Number.isInteger(data.EDAD_MINIMA) ||
            !Number.isInteger(data.EDAD_MAXIMA) ||
            !Number.isInteger(data.CAPACIDAD) ||
            data.CAPACIDAD <= 0 ||
            data.EDAD_MINIMA < 0 ||
            data.EDAD_MAXIMA < data.EDAD_MINIMA
        ) {
            $('errorFormulario').textContent =
                'Revisa los datos ingresados.';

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
                    datos.error || 'No se pudo guardar el grupo.'
                );
            }

            modal('modal', false);

            mostrarAlerta('success', id
                ? 'Grupo actualizado correctamente.'
                : 'Grupo registrado correctamente.'
            );

            await cargar();

        } catch (error) {
            $('errorFormulario').textContent = error.message;
        }
    });

    // Carga inicial
    cargar();

})();