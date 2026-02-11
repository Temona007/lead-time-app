// Main Application Logic
class ProductionApp {
    constructor() {
        this.resources = [];
        this.jobs = [];
        this.scheduler = null;
        this.currentEditingResource = null;
        this.currentEditingJob = null;
        this.operationCounter = 0;

        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.renderResources();
        this.renderJobs();
        this.renderLeadTimes();
    }

    // Data Management
    loadData() {
        // Load from localStorage or use demo data
        const savedResources = localStorage.getItem('productionResources');
        const savedJobs = localStorage.getItem('productionJobs');

        if (savedResources) {
            this.resources = JSON.parse(savedResources);
        } else {
            this.resources = [...demoData.resources];
            this.saveResources();
        }

        if (savedJobs) {
            this.jobs = JSON.parse(savedJobs);
        } else {
            this.jobs = [...demoData.jobs];
            this.saveJobs();
        }

        this.updateScheduler();
    }

    saveResources() {
        localStorage.setItem('productionResources', JSON.stringify(this.resources));
    }

    saveJobs() {
        localStorage.setItem('productionJobs', JSON.stringify(this.jobs));
    }

    updateScheduler() {
        this.scheduler = new ProductionScheduler(this.resources, this.jobs);
    }

    // Event Listeners
    setupEventListeners() {
        // Resource modal
        document.getElementById('addResourceBtn').addEventListener('click', () => this.openResourceModal());
        document.getElementById('resourceForm').addEventListener('submit', (e) => this.handleResourceSubmit(e));
        document.getElementById('cancelResourceBtn').addEventListener('click', () => this.closeResourceModal());
        document.querySelector('#resourceModal .close').addEventListener('click', () => this.closeResourceModal());

        // Job modal
        document.getElementById('addJobBtn').addEventListener('click', () => this.openJobModal());
        document.getElementById('jobForm').addEventListener('submit', (e) => this.handleJobSubmit(e));
        document.getElementById('cancelJobBtn').addEventListener('click', () => this.closeJobModal());
        document.querySelector('#jobModal .close').addEventListener('click', () => this.closeJobModal());
        document.getElementById('addOperationBtn').addEventListener('click', () => this.addOperationInput());

        // Schedule generation
        document.getElementById('generateScheduleBtn').addEventListener('click', () => this.generateSchedule());

        // Close modals on outside click
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeResourceModal();
                this.closeJobModal();
            }
        });
    }

    // Resource Management
    openResourceModal(resource = null) {
        this.currentEditingResource = resource;
        const modal = document.getElementById('resourceModal');
        const form = document.getElementById('resourceForm');
        const title = document.getElementById('resourceModalTitle');

        if (resource) {
            title.textContent = 'Edit Resource';
            document.getElementById('resourceId').value = resource.id;
            document.getElementById('resourceName').value = resource.name;
            document.getElementById('resourceType').value = resource.type;
            document.getElementById('availableHours').value = resource.availableHours;
            document.getElementById('setupTime').value = resource.setupTime;
            document.getElementById('capacity').value = resource.capacity || '';
        } else {
            title.textContent = 'Add Resource';
            form.reset();
            document.getElementById('resourceId').value = '';
        }

        modal.classList.add('show');
    }

    closeResourceModal() {
        document.getElementById('resourceModal').classList.remove('show');
        this.currentEditingResource = null;
    }

    handleResourceSubmit(e) {
        e.preventDefault();
        
        const id = document.getElementById('resourceId').value || `res-${Date.now()}`;
        const resource = {
            id,
            name: document.getElementById('resourceName').value,
            type: document.getElementById('resourceType').value,
            availableHours: parseFloat(document.getElementById('availableHours').value),
            setupTime: parseFloat(document.getElementById('setupTime').value),
            capacity: document.getElementById('capacity').value ? parseInt(document.getElementById('capacity').value) : null
        };

        if (this.currentEditingResource) {
            const index = this.resources.findIndex(r => r.id === resource.id);
            if (index !== -1) {
                this.resources[index] = resource;
            }
        } else {
            this.resources.push(resource);
        }

        this.saveResources();
        this.updateScheduler();
        this.renderResources();
        this.closeResourceModal();
    }

    editResource(id) {
        const resource = this.resources.find(r => r.id === id);
        if (resource) {
            this.openResourceModal(resource);
        }
    }

    deleteResource(id) {
        if (confirm('Are you sure you want to delete this resource?')) {
            this.resources = this.resources.filter(r => r.id !== id);
            this.saveResources();
            this.updateScheduler();
            this.renderResources();
        }
    }

    renderResources() {
        const container = document.getElementById('resourcesGrid');
        container.innerHTML = '';

        if (this.resources.length === 0) {
            container.innerHTML = '<p class="empty-state">No resources added yet. Click "Add Resource" to get started.</p>';
            return;
        }

        this.resources.forEach(resource => {
            const card = document.createElement('div');
            card.className = 'resource-card';
            card.innerHTML = `
                <h3>${resource.name}</h3>
                <p><strong>Type:</strong> ${resource.type}</p>
                <p><strong>Available:</strong> ${resource.availableHours} hrs/day</p>
                <p><strong>Setup Time:</strong> ${resource.setupTime} hrs</p>
                ${resource.capacity ? `<p><strong>Capacity:</strong> ${resource.capacity}</p>` : ''}
                <div class="resource-actions">
                    <button class="btn btn-secondary btn-small" onclick="app.editResource('${resource.id}')">Edit</button>
                    <button class="btn btn-danger" onclick="app.deleteResource('${resource.id}')">Delete</button>
                </div>
            `;
            container.appendChild(card);
        });
    }

    // Job Management
    openJobModal(job = null) {
        this.currentEditingJob = job;
        const modal = document.getElementById('jobModal');
        const form = document.getElementById('jobForm');
        const title = document.getElementById('jobModalTitle');
        const operationsContainer = document.getElementById('operationsContainer');

        if (job) {
            title.textContent = 'Edit Job';
            document.getElementById('jobId').value = job.id;
            document.getElementById('jobProductName').value = job.productName;
            document.getElementById('jobQuantity').value = job.quantity;
            document.getElementById('jobDueDate').value = job.dueDate;
            document.getElementById('jobPriority').value = job.priority;
            
            operationsContainer.innerHTML = '';
            job.operations.forEach((op, index) => {
                this.addOperationInput(op, index);
            });
        } else {
            title.textContent = 'Add Production Job';
            form.reset();
            document.getElementById('jobId').value = '';
            operationsContainer.innerHTML = '';
            this.addOperationInput();
        }

        modal.classList.add('show');
    }

    closeJobModal() {
        document.getElementById('jobModal').classList.remove('show');
        this.currentEditingJob = null;
    }

    addOperationInput(operation = null, index = null) {
        const container = document.getElementById('operationsContainer');
        const operationIndex = index !== null ? index : container.children.length;

        const operationDiv = document.createElement('div');
        operationDiv.className = 'operation-input-group';
        operationDiv.setAttribute('data-operation-index', operationIndex);
        operationDiv.innerHTML = `
            <input type="text" placeholder="Operation name" value="${operation?.name || ''}" required 
                   class="operation-name-input">
            <select class="operation-resource-select" required>
                <option value="">Select Resource</option>
                ${this.resources.map(r => 
                    `<option value="${r.id}" ${operation?.resourceId === r.id ? 'selected' : ''}>${r.name}</option>`
                ).join('')}
            </select>
            <input type="number" placeholder="Hours" step="0.5" min="0.5" value="${operation?.processingTime || ''}" required
                   class="operation-time-input">
            <button type="button" class="btn btn-danger btn-small" onclick="this.parentElement.remove()">×</button>
        `;
        container.appendChild(operationDiv);
    }

    handleJobSubmit(e) {
        e.preventDefault();
        
        const id = document.getElementById('jobId').value || `job-${Date.now()}`;
        const operationsContainer = document.getElementById('operationsContainer');
        const operations = [];

        Array.from(operationsContainer.children).forEach((div, index) => {
            const nameInput = div.querySelector('.operation-name-input');
            const resourceSelect = div.querySelector('.operation-resource-select');
            const timeInput = div.querySelector('.operation-time-input');

            if (nameInput && resourceSelect && timeInput && nameInput.value && resourceSelect.value && timeInput.value) {
                operations.push({
                    id: `op-${id}-${index}`,
                    name: nameInput.value,
                    resourceId: resourceSelect.value,
                    processingTime: parseFloat(timeInput.value)
                });
            }
        });

        if (operations.length === 0) {
            alert('Please add at least one operation');
            return;
        }

        const job = {
            id,
            productName: document.getElementById('jobProductName').value,
            quantity: parseInt(document.getElementById('jobQuantity').value),
            dueDate: document.getElementById('jobDueDate').value,
            priority: document.getElementById('jobPriority').value,
            operations
        };

        if (this.currentEditingJob) {
            const index = this.jobs.findIndex(j => j.id === job.id);
            if (index !== -1) {
                this.jobs[index] = job;
            }
        } else {
            this.jobs.push(job);
        }

        this.saveJobs();
        this.updateScheduler();
        this.renderJobs();
        this.renderLeadTimes();
        this.closeJobModal();
    }

    editJob(id) {
        const job = this.jobs.find(j => j.id === id);
        if (job) {
            this.openJobModal(job);
        }
    }

    deleteJob(id) {
        if (confirm('Are you sure you want to delete this job?')) {
            this.jobs = this.jobs.filter(j => j.id !== id);
            this.saveJobs();
            this.updateScheduler();
            this.renderJobs();
            this.renderLeadTimes();
        }
    }

    renderJobs() {
        const container = document.getElementById('jobsList');
        container.innerHTML = '';

        if (this.jobs.length === 0) {
            container.innerHTML = '<p class="empty-state">No jobs added yet. Click "Add Job" to get started.</p>';
            return;
        }

        this.jobs.forEach(job => {
            const card = document.createElement('div');
            card.className = `job-card priority-${job.priority}`;
            
            const dueDate = new Date(job.dueDate);
            const formattedDate = dueDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

            card.innerHTML = `
                <div class="job-header">
                    <div>
                        <div class="job-title">${job.productName}</div>
                        <span class="priority-badge priority-${job.priority}">${job.priority}</span>
                    </div>
                </div>
                <div class="job-details">
                    <div class="job-detail-item">
                        <span class="job-detail-label">Job ID</span>
                        <span class="job-detail-value">${job.id}</span>
                    </div>
                    <div class="job-detail-item">
                        <span class="job-detail-label">Quantity</span>
                        <span class="job-detail-value">${job.quantity}</span>
                    </div>
                    <div class="job-detail-item">
                        <span class="job-detail-label">Due Date</span>
                        <span class="job-detail-value">${formattedDate}</span>
                    </div>
                </div>
                <div class="operations-list">
                    <h4>Operations (${job.operations.length})</h4>
                    ${job.operations.map(op => {
                        const resource = this.resources.find(r => r.id === op.resourceId);
                        return `
                            <div class="operation-item">
                                <span>${op.name}</span>
                                <span><strong>${resource?.name || 'Unknown'}</strong> - ${op.processingTime} hrs</span>
                            </div>
                        `;
                    }).join('')}
                </div>
                <div class="job-actions">
                    <button class="btn btn-secondary btn-small" onclick="app.editJob('${job.id}')">Edit</button>
                    <button class="btn btn-danger btn-small" onclick="app.deleteJob('${job.id}')">Delete</button>
                </div>
            `;
            container.appendChild(card);
        });
    }

    // Schedule Generation
    generateSchedule() {
        if (this.jobs.length === 0) {
            alert('Please add at least one job before generating a schedule.');
            return;
        }

        if (this.resources.length === 0) {
            alert('Please add at least one resource before generating a schedule.');
            return;
        }

        this.updateScheduler();
        const schedule = this.scheduler.generateSchedule();
        this.renderSchedule(schedule);
        this.renderLeadTimes();
    }

    renderSchedule(schedule) {
        const container = document.getElementById('scheduleContainer');
        
        if (schedule.length === 0) {
            container.innerHTML = '<p class="empty-state">No schedule items found.</p>';
            return;
        }

        // Group schedule by job
        const scheduleByJob = {};
        schedule.forEach(item => {
            if (!scheduleByJob[item.jobId]) {
                scheduleByJob[item.jobId] = [];
            }
            scheduleByJob[item.jobId].push(item);
        });

        // Find date range
        const allDates = schedule.flatMap(item => [item.startTime, item.endTime]);
        const minDate = new Date(Math.min(...allDates));
        const maxDate = new Date(Math.max(...allDates));
        
        // Generate date headers
        const dates = [];
        const currentDate = new Date(minDate);
        while (currentDate <= maxDate) {
            dates.push(new Date(currentDate));
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // Calculate total hours span
        const totalHours = (maxDate - minDate) / (1000 * 60 * 60);
        const hoursPerPixel = 100 / totalHours; // 100% width

        let html = '<div class="gantt-chart">';
        
        // Header
        html += '<div class="gantt-header">';
        html += '<div class="gantt-label">Job / Operation</div>';
        dates.forEach(date => {
            const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            html += `<div style="flex: 1; text-align: center;">${dateStr}</div>`;
        });
        html += '</div>';

        // Rows
        Object.keys(scheduleByJob).forEach(jobId => {
            const job = this.jobs.find(j => j.id === jobId);
            const items = scheduleByJob[jobId].sort((a, b) => a.startTime - b.startTime);
            
            items.forEach((item, opIndex) => {
                const startOffset = (item.startTime - minDate) / (1000 * 60 * 60) * hoursPerPixel;
                const duration = (item.endTime - item.startTime) / (1000 * 60 * 60) * hoursPerPixel;
                
                html += '<div class="gantt-row">';
                html += `<div class="gantt-label">${job.productName} - ${item.operationName}</div>`;
                html += '<div class="gantt-bar-container">';
                html += `<div class="gantt-bar operation-${(opIndex % 4) + 1}" 
                             style="left: ${startOffset}%; width: ${duration}%;"
                             title="${item.operationName} on ${item.resourceName} (${item.duration} hrs)">
                        ${item.operationName}
                    </div>`;
                html += '</div></div>';
            });
        });

        html += '</div>';
        container.innerHTML = html;
    }

    // Lead Time Analysis
    renderLeadTimes() {
        const container = document.getElementById('leadtimesList');
        container.innerHTML = '';

        if (this.jobs.length === 0) {
            container.innerHTML = '<p class="empty-state">Add jobs to see lead time analysis.</p>';
            return;
        }

        this.updateScheduler();
        const analysis = this.scheduler.getLeadTimeAnalysis();

        analysis.forEach(item => {
            const card = document.createElement('div');
            card.className = 'leadtime-card';
            
            const dueDate = new Date(item.dueDate);
            const formattedDueDate = dueDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
            
            const startDateStr = item.startDate ? 
                item.startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A';
            const endDateStr = item.endDate ? 
                item.endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A';

            card.innerHTML = `
                <div class="leadtime-header">
                    <h3>${item.jobName}</h3>
                    <div class="leadtime-value">${item.totalDays} days</div>
                </div>
                <div class="leadtime-details">
                    <div class="leadtime-detail-item">
                        <div class="leadtime-detail-label">Due Date</div>
                        <div class="leadtime-detail-value">${formattedDueDate}</div>
                    </div>
                    <div class="leadtime-detail-item">
                        <div class="leadtime-detail-label">Start Date</div>
                        <div class="leadtime-detail-value">${startDateStr}</div>
                    </div>
                    <div class="leadtime-detail-item">
                        <div class="leadtime-detail-label">End Date</div>
                        <div class="leadtime-detail-value">${endDateStr}</div>
                    </div>
                    <div class="leadtime-detail-item">
                        <div class="leadtime-detail-label">Processing Time</div>
                        <div class="leadtime-detail-value">${item.processingTime.toFixed(1)} hrs</div>
                    </div>
                    <div class="leadtime-detail-item">
                        <div class="leadtime-detail-label">Setup Time</div>
                        <div class="leadtime-detail-value">${item.setupTime.toFixed(1)} hrs</div>
                    </div>
                    <div class="leadtime-detail-item">
                        <div class="leadtime-detail-label">Queue Time</div>
                        <div class="leadtime-detail-value">${item.queueTime.toFixed(1)} hrs</div>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });
    }
}

// Initialize app when DOM is ready
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ProductionApp();
});
