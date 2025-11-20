// Array para almacenar todos los pagos
let payments = [];
let generalChart = null;
let individualCharts = {};

// --- Colores para el tema Oscuro (Actualizados) ---
const PRIMARY_VIOLET = '#B095F7'; 
const SUCCESS_LAVENDER = '#D3D3FF'; 
const WARNING_COLOR = '#CF6679'; 

// --- Elementos del DOM ---
const form = document.getElementById('payment-form');
const paymentsTableBody = document.querySelector('#payments-table tbody');
const totalMonthlyGoalElement = document.querySelector('#total-monthly-goal .amount');
const totalSpentOverallElement = document.querySelector('#total-spent-overall .amount');
const totalPaymentsCountElement = document.querySelector('#total-payments-count .amount');
const individualChartsContainer = document.getElementById('individual-charts-container');
const noChartsMessage = document.getElementById('no-charts-message');

// Modal Elements
const registerAllButton = document.getElementById('register-all-button');
const paymentModal = document.getElementById('payment-modal');
const closeModalButton = document.querySelector('.close-button');
const modalPaymentsList = document.getElementById('modal-payments-list');
const modalForm = document.getElementById('modal-form');
const confirmPaymentsButton = document.getElementById('confirm-payments-button');
const modalMessage = document.querySelector('.modal-message');


// --- Funciones de Utilidad ---

// Formatea un número a moneda
const formatCurrency = (amount) => {
    return `$ ${parseFloat(amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
};

// Carga los datos guardados en LocalStorage al iniciar
const loadPayments = () => {
    const storedPayments = localStorage.getItem('monthlyPayments');
    if (storedPayments) {
        payments = JSON.parse(storedPayments);
        renderTable();
        updateGeneralMetrics();
        renderAllIndividualCharts();
        renderGeneralChart();
    }
};

// Guarda los datos en LocalStorage
const savePayments = () => {
    localStorage.setItem('monthlyPayments', JSON.stringify(payments));
};

// --- Lógica del Gráfico (Chart.js) ---

// Renderiza o actualiza el gráfico general (Dona/Pie)
const renderGeneralChart = () => {
    if (generalChart) {
        generalChart.destroy();
    }

    const totalGoal = payments.reduce((sum, p) => sum + p.monthlyAmount, 0);
    const totalSpent = payments.reduce((sum, p) => sum + (p.monthlyAmount * p.paidMonths), 0);
    const totalRemaining = payments.reduce((sum, p) => sum + (p.monthlyAmount * (p.totalMonths - p.paidMonths)), 0);
    
    if (totalGoal === 0) {
        document.getElementById('general-progress-chart').style.display = 'none';
        return;
    } else {
        document.getElementById('general-progress-chart').style.display = 'block';
    }

    const ctx = document.getElementById('general-progress-chart').getContext('2d');
    generalChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Pagado Acumulado', 'Total Pendiente'],
            datasets: [{
                data: [totalSpent, totalRemaining],
                backgroundColor: [
                    SUCCESS_LAVENDER, // Lavanda para pagado
                    PRIMARY_VIOLET // Violeta para pendiente
                ],
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            aspectRatio: 1, 
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: 'white' 
                    }
                },
                title: {
                    display: true,
                    text: 'Distribución Total de Gastos',
                    color: 'white' 
                }
            }
        }
    });
};

// Renderiza o actualiza un gráfico individual (Barra)
const renderIndividualChart = (payment) => {
    const chartId = `chart-${payment.id}`;
    const progress = (payment.paidMonths / payment.totalMonths) * 100;
    
    if (individualCharts[payment.id]) {
        individualCharts[payment.id].destroy();
    }

    const chartContainer = document.createElement('div');
    chartContainer.className = 'chart-container-individual';
    chartContainer.id = `container-${payment.id}`;
    chartContainer.innerHTML = `
        <h4>Progreso de: ${payment.name}</h4>
        <canvas id="${chartId}"></canvas>
    `;

    const existingContainer = document.getElementById(`container-${payment.id}`);
    if (existingContainer) {
        individualChartsContainer.replaceChild(chartContainer, existingContainer);
    } else {
        individualChartsContainer.appendChild(chartContainer);
    }

    const ctx = document.getElementById(chartId).getContext('2d');
    individualCharts[payment.id] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [`${payment.name}`],
            datasets: [{
                label: 'Meses Pagados',
                data: [payment.paidMonths],
                backgroundColor: SUCCESS_LAVENDER,
            }, {
                label: 'Meses Pendientes',
                data: [payment.totalMonths - payment.paidMonths],
                backgroundColor: PRIMARY_VIOLET,
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            aspectRatio: 3, 
            scales: {
                x: {
                    stacked: true,
                    max: payment.totalMonths,
                    title: {
                        display: true,
                        text: 'Meses',
                        color: 'white'
                    },
                    ticks: {
                        color: 'white'
                    },
                    grid: {
                        color: '#333333'
                    }
                },
                y: {
                    stacked: true,
                    display: false 
                }
            },
            plugins: {
                title: {
                    display: true,
                    text: `Progreso: ${progress.toFixed(1)}%`,
                    color: 'white'
                },
                legend: {
                    position: 'bottom',
                    labels: {
                        color: 'white'
                    }
                }
            }
        }
    });
    
    noChartsMessage.style.display = 'none';
};

// Renderiza todos los gráficos individuales
const renderAllIndividualCharts = () => {
    Object.values(individualCharts).forEach(chart => chart.destroy());
    individualCharts = {};
    individualChartsContainer.innerHTML = '';
    
    if (payments.length === 0) {
        noChartsMessage.style.display = 'block';
    } else {
        payments.forEach(renderIndividualChart);
    }
};

// --- Lógica de Métricas y Tabla ---

// Actualiza las métricas generales en las tarjetas
const updateGeneralMetrics = () => {
    const totalMonthlyGoal = payments.reduce((sum, p) => sum + p.monthlyAmount, 0);
    const totalSpentOverall = payments.reduce((sum, p) => sum + (p.monthlyAmount * p.paidMonths), 0);
    const paymentsCount = payments.filter(p => p.paidMonths < p.totalMonths).length;

    totalMonthlyGoalElement.textContent = formatCurrency(totalMonthlyGoal);
    totalSpentOverallElement.textContent = formatCurrency(totalSpentOverall);
    totalPaymentsCountElement.textContent = paymentsCount;
    
    renderGeneralChart();
    
    // Desactivar el botón de registro si no hay pagos pendientes
    if (paymentsCount === 0 && payments.length > 0) {
        registerAllButton.disabled = true;
        registerAllButton.textContent = "Todos los pagos completados 🎉";
    } else if (payments.length === 0) {
        registerAllButton.disabled = true;
        registerAllButton.textContent = "Añade pagos para comenzar";
    } else {
        registerAllButton.disabled = false;
        registerAllButton.textContent = "Registrar Pago del Mes 📅";
    }
};

// Renderiza la tabla completa
const renderTable = () => {
    paymentsTableBody.innerHTML = '';
    payments.forEach(payment => {
        const tr = document.createElement('tr');
        const totalAmount = payment.monthlyAmount * payment.totalMonths;
        const progress = (payment.paidMonths / payment.totalMonths) * 100;
        const isComplete = payment.paidMonths >= payment.totalMonths;
        
        // Define el color de fondo para la celda de meses pagados (usa lavanda para completado)
        const paidMonthsBg = isComplete ? '#33334d' : 'transparent'; 

        tr.innerHTML = `
            <td>${payment.name}</td>
            <td>${formatCurrency(payment.monthlyAmount)}</td>
            <td>${payment.totalMonths}</td>
            <td style="background-color: ${paidMonthsBg};">
                <input type="number" 
                       data-id="${payment.id}" 
                       class="paid-months-input" 
                       value="${payment.paidMonths}" 
                       min="0" 
                       max="${payment.totalMonths}" 
                       style="width: 60px; text-align: center; background-color: inherit; color: inherit; border: 1px solid var(--border-color);"
                       ${isComplete ? 'disabled' : ''}>
            </td>
            <td>
                <div class="progress-bar-container">
                    <div class="progress-bar" style="width: ${progress.toFixed(1)}%; background-color: ${isComplete ? PRIMARY_VIOLET : SUCCESS_LAVENDER};"></div>
                </div>
                ${progress.toFixed(1)}% ${isComplete ? '(Completado)' : ''}
            </td>
            <td>${formatCurrency(totalAmount)}</td>
            <td>
                <button class="delete-btn" data-id="${payment.id}">Eliminar</button>
            </td>
        `;
        paymentsTableBody.appendChild(tr);
    });
    
    document.querySelectorAll('.paid-months-input').forEach(input => {
        input.addEventListener('change', handlePaidMonthsChange);
        input.style.backgroundColor = 'transparent';
        input.style.color = 'inherit';
    });
    
    document.querySelectorAll('.delete-btn').forEach(button => {
        button.addEventListener('click', handleDeletePayment);
    });
};

// --- Lógica del Modal ---

// Abre el modal y genera la lista de pagos pendientes
const openModal = () => {
    modalPaymentsList.innerHTML = '';
    modalMessage.textContent = '';
    
    const pendingPayments = payments.filter(p => p.paidMonths < p.totalMonths);
    
    if (pendingPayments.length === 0) {
        modalPaymentsList.innerHTML = '<p style="text-align: center; color: var(--warning-color);">¡No hay pagos pendientes por registrar este mes!</p>';
        confirmPaymentsButton.disabled = true;
    } else {
        pendingPayments.forEach(payment => {
            const isCompletedNext = (payment.paidMonths + 1) === payment.totalMonths;
            
            const item = document.createElement('div');
            item.innerHTML = `
                <label>
                    <input type="checkbox" name="paid-item" value="${payment.id}">
                    **${payment.name}** (${formatCurrency(payment.monthlyAmount)}) 
                    ${isCompletedNext ? '<span style="color: ' + PRIMARY_VIOLET + '; font-size: 0.9em; margin-left: 10px;">(Último Pago)</span>' : ''}
                </label>
            `;
            modalPaymentsList.appendChild(item);
        });
        confirmPaymentsButton.disabled = false;
    }
    
    // CLAVE: Esto asegura que el modal sea visible
    paymentModal.style.display = 'block';
};

// Cierra el modal
const closeModal = () => {
    paymentModal.style.display = 'none';
};

// Maneja la confirmación de pagos en el modal
const handleModalSubmit = (e) => {
    e.preventDefault();
    
    const paidIds = Array.from(document.querySelectorAll('#modal-payments-list input[type="checkbox"]:checked'))
                        .map(cb => parseInt(cb.value));
    
    if (paidIds.length === 0) {
        modalMessage.textContent = 'Por favor, selecciona al menos un pago.';
        return;
    }
    
    let paymentsUpdated = false;
    payments = payments.map(p => {
        if (paidIds.includes(p.id) && p.paidMonths < p.totalMonths) {
            p.paidMonths += 1;
            paymentsUpdated = true;
        }
        return p;
    });
    
    if (paymentsUpdated) {
        savePayments();
        renderTable();
        updateGeneralMetrics();
        renderAllIndividualCharts();
        closeModal();
    } else {
        modalMessage.textContent = 'Parece que no seleccionaste pagos válidos o ya están completos.';
    }
};

// --- Lógica de Eventos ---

// Maneja la sumisión del formulario de nuevo pago
const handleFormSubmit = (e) => {
    e.preventDefault();
    
    const name = document.getElementById('name').value;
    const totalMonths = parseInt(document.getElementById('totalMonths').value);
    const monthlyAmount = parseFloat(document.getElementById('monthlyAmount').value);
    
    if (name && totalMonths > 0 && monthlyAmount > 0) {
        const newPayment = {
            id: Date.now(),
            name: name,
            totalMonths: totalMonths,
            monthlyAmount: monthlyAmount,
            paidMonths: 0
        };
        
        payments.push(newPayment);
        savePayments();
        renderTable();
        updateGeneralMetrics();
        renderIndividualChart(newPayment);
        
        form.reset();
    }
};

// Maneja el cambio en el número de meses pagados (manual en tabla)
const handlePaidMonthsChange = (e) => {
    const paymentId = parseInt(e.target.dataset.id);
    let newPaidMonths = parseInt(e.target.value);
    const payment = payments.find(p => p.id === paymentId);
    
    if (payment) {
        if (newPaidMonths < 0) {
            newPaidMonths = 0;
        } else if (newPaidMonths > payment.totalMonths) {
            newPaidMonths = payment.totalMonths;
        }
        
        payment.paidMonths = newPaidMonths;
        e.target.value = newPaidMonths;
        
        savePayments();
        renderTable();
        updateGeneralMetrics();
        renderIndividualChart(payment);
    }
};

// Maneja la eliminación de un pago
const handleDeletePayment = (e) => {
    const paymentId = parseInt(e.target.dataset.id);
    
    payments = payments.filter(p => p.id !== paymentId);
    
    if (individualCharts[paymentId]) {
        individualCharts[paymentId].destroy();
        delete individualCharts[paymentId];
    }
    
    const chartContainer = document.getElementById(`container-${paymentId}`);
    if (chartContainer) {
        chartContainer.remove();
    }
    
    savePayments();
    renderTable();
    updateGeneralMetrics();
    
    if (payments.length === 0) {
        noChartsMessage.style.display = 'block';
    }
};

// --- Inicialización ---
document.addEventListener('DOMContentLoaded', () => {
    form.addEventListener('submit', handleFormSubmit);
    
    // Eventos del Modal
    registerAllButton.addEventListener('click', openModal);
    closeModalButton.addEventListener('click', closeModal);
    modalForm.addEventListener('submit', handleModalSubmit);
    
    // Cerrar el modal al hacer clic fuera de él
    window.addEventListener('click', (event) => {
        if (event.target == paymentModal) {
            closeModal();
        }
    });
    
    loadPayments();
});