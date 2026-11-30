(function () {
    'use strict';

    var API_URL = '/api/asistencia';
    var form = document.getElementById('formNuevaAsistencia');
    var estado = document.getElementById('estado');
    var horaEntrada = document.getElementById('horaEntrada');

    function mostrarAlerta(tipo, texto) {
        var successBox = document.getElementById('alertSuccess');
        var errorBox = document.getElementById('alertError');

        if (successBox) successBox.style.display = 'none';
        if (errorBox) errorBox.style.display = 'none';

        if (tipo === 'success' && successBox) {
            var msgSuccess = document.getElementById('msgSuccess');
            if (msgSuccess) msgSuccess.textContent = texto;
            successBox.style.display = 'flex';
        } else if (tipo === 'error' && errorBox) {
            var msgError = document.getElementById('msgError');
            if (msgError) msgError.textContent = texto;
            errorBox.style.display = 'flex';
        }
    }

    function obtenerValor(id) {
        var el = document.getElementById(id);
        return el ? el.value.trim() : '';
    }

    function actualizarEstado() {
        if (estado.value === 'Ausente') {
            horaEntrada.value = '';
            horaEntrada.disabled = true;
            horaEntrada.required = false;
        } else {
            horaEntrada.disabled = false;
            horaEntrada.required = true;
        }
    }

    if (!form) return;

    estado.addEventListener('change', actualizarEstado);
    actualizarEstado();

    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        var payload = {
            IDENTIFICACION: obtenerValor('identificacion'),
            FECHA: obtenerValor('fecha'),
            HORA_ENTRADA: estado.value === 'Ausente' ? null : obtenerValor('horaEntrada'),
            ESTADO: obtenerValor('estado')
        };

        if (!payload.IDENTIFICACION || !payload.FECHA || !payload.ESTADO) {
            mostrarAlerta('error', 'Por favor completa los campos obligatorios.');
            return;
        }

        if (payload.ESTADO === 'Presente' && !payload.HORA_ENTRADA) {
            mostrarAlerta('error', 'Debe ingresar la hora de entrada.');
            return;
        }

        var submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        try {
            var res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                throw new Error('HTTP ' + res.status);
            }

            mostrarAlerta('success', 'Asistencia registrada correctamente. Redirigiendo...');

            setTimeout(function () {
                window.location.href = '/asistencia';
            }, 600);

        } catch (err) {
            console.error('Error al registrar asistencia:', err);
            mostrarAlerta('error', 'No se pudo registrar la asistencia. Revisa los datos e inténtalo de nuevo.');
            if (submitBtn) submitBtn.disabled = false;
        }
    });
})();