// Production Scheduling Algorithm
class ProductionScheduler {
    constructor(resources, jobs) {
        this.resources = resources;
        this.jobs = jobs;
        this.schedule = [];
        this.resourceTimeline = {};
        this.initializeResourceTimeline();
    }

    initializeResourceTimeline() {
        this.resources.forEach(resource => {
            this.resourceTimeline[resource.id] = [];
        });
    }

    // Calculate lead time for a job
    calculateLeadTime(job) {
        const resource = this.resources.find(r => r.id === job.operations[0]?.resourceId);
        if (!resource) return { totalLeadTime: 0, startDate: null, endDate: null };

        let totalProcessingTime = 0;
        let totalSetupTime = 0;
        let queueTime = 0;

        job.operations.forEach((operation, index) => {
            const opResource = this.resources.find(r => r.id === operation.resourceId);
            if (opResource) {
                // Processing time (scaled by quantity if needed)
                totalProcessingTime += operation.processingTime;
                
                // Setup time (only once per operation type)
                if (index === 0 || job.operations[index - 1].resourceId !== operation.resourceId) {
                    totalSetupTime += opResource.setupTime || 0;
                }
            }
        });

        // Calculate queue time based on resource availability
        const firstResource = this.resources.find(r => r.id === job.operations[0]?.resourceId);
        if (firstResource) {
            const currentLoad = this.getResourceCurrentLoad(firstResource.id);
            queueTime = Math.max(0, currentLoad / firstResource.availableHours);
        }

        const totalLeadTime = queueTime + totalSetupTime + totalProcessingTime;
        
        return {
            totalLeadTime: Math.ceil(totalLeadTime),
            processingTime: totalProcessingTime,
            setupTime: totalSetupTime,
            queueTime: queueTime
        };
    }

    getResourceCurrentLoad(resourceId) {
        const timeline = this.resourceTimeline[resourceId] || [];
        return timeline.reduce((total, slot) => total + slot.duration, 0);
    }

    // Generate production schedule
    generateSchedule() {
        this.schedule = [];
        this.initializeResourceTimeline();

        // Sort jobs by priority and due date
        const sortedJobs = [...this.jobs].sort((a, b) => {
            const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
            const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
            if (priorityDiff !== 0) return priorityDiff;
            
            return new Date(a.dueDate) - new Date(b.dueDate);
        });

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        sortedJobs.forEach(job => {
            const jobSchedule = this.scheduleJob(job, today);
            this.schedule.push(...jobSchedule);
        });

        return this.schedule;
    }

    scheduleJob(job, startDate) {
        const jobSchedule = [];
        let currentTime = new Date(startDate);
        currentTime.setHours(8, 0, 0, 0); // Start at 8 AM

        job.operations.forEach((operation, index) => {
            const resource = this.resources.find(r => r.id === operation.resourceId);
            if (!resource) return;

            // Check if we need to move to next day
            const resourceHours = resource.availableHours;
            const currentHour = currentTime.getHours();
            
            if (currentHour >= resourceHours + 8) {
                currentTime.setDate(currentTime.getDate() + 1);
                currentTime.setHours(8, 0, 0, 0);
            }

            // Check if setup time is needed (switching resources or first operation)
            const needsSetup = index === 0 || job.operations[index - 1].resourceId !== operation.resourceId;
            const totalDuration = operation.processingTime + (needsSetup ? resource.setupTime : 0);

            // Find next available slot for this resource
            const nextAvailableSlot = this.findNextAvailableSlot(
                resource.id,
                currentTime,
                totalDuration
            );

            const startTime = new Date(nextAvailableSlot);
            const endTime = new Date(startTime);
            endTime.setHours(endTime.getHours() + totalDuration);

            const scheduleItem = {
                jobId: job.id,
                jobName: job.productName,
                operationId: operation.id,
                operationName: operation.name,
                resourceId: resource.id,
                resourceName: resource.name,
                startTime: new Date(startTime),
                endTime: new Date(endTime),
                duration: operation.processingTime,
                setupTime: needsSetup ? resource.setupTime : 0
            };

            jobSchedule.push(scheduleItem);

            // Add to resource timeline
            this.resourceTimeline[resource.id].push({
                start: new Date(startTime),
                end: new Date(endTime),
                duration: totalDuration,
                jobId: job.id
            });

            // Move to next operation
            currentTime = new Date(endTime);
        });

        return jobSchedule;
    }

    findNextAvailableSlot(resourceId, startTime, duration) {
        const timeline = this.resourceTimeline[resourceId] || [];
        const resource = this.resources.find(r => r.id === resourceId);
        if (!resource) return startTime;

        // Sort timeline by start time
        timeline.sort((a, b) => a.start.getTime() - b.start.getTime());

        let candidateTime = new Date(startTime);
        const resourceHours = resource.availableHours;
        const workStartHour = 8;
        const workEndHour = workStartHour + resourceHours;

        // Normalize candidate time to working hours
        const normalizeTime = (time) => {
            const normalized = new Date(time);
            const hour = normalized.getHours();
            
            if (hour < workStartHour) {
                normalized.setHours(workStartHour, 0, 0, 0);
            } else if (hour >= workEndHour) {
                normalized.setDate(normalized.getDate() + 1);
                normalized.setHours(workStartHour, 0, 0, 0);
            }
            return normalized;
        };

        candidateTime = normalizeTime(candidateTime);

        // If no existing slots, return normalized start time
        if (timeline.length === 0) {
            return candidateTime;
        }

        // Check if we can fit before first slot
        const firstSlot = timeline[0];
        const candidateEnd = new Date(candidateTime);
        candidateEnd.setHours(candidateEnd.getHours() + duration);
        
        if (candidateEnd <= firstSlot.start) {
            return candidateTime;
        }

        // Try to fit between slots
        for (let i = 0; i < timeline.length - 1; i++) {
            const currentSlot = timeline[i];
            const nextSlot = timeline[i + 1];
            
            candidateTime = new Date(currentSlot.end);
            candidateTime = normalizeTime(candidateTime);
            
            candidateEnd.setTime(candidateTime.getTime());
            candidateEnd.setHours(candidateEnd.getHours() + duration);
            
            if (candidateEnd <= nextSlot.start) {
                return candidateTime;
            }
        }

        // Place after last slot
        const lastSlot = timeline[timeline.length - 1];
        candidateTime = new Date(lastSlot.end);
        return normalizeTime(candidateTime);
    }

    // Get lead time analysis for all jobs
    getLeadTimeAnalysis() {
        const analysis = [];
        
        this.jobs.forEach(job => {
            const leadTimeData = this.calculateLeadTime(job);
            const scheduleItems = this.schedule.filter(item => item.jobId === job.id);
            
            let startDate = null;
            let endDate = null;
            
            if (scheduleItems.length > 0) {
                startDate = new Date(Math.min(...scheduleItems.map(item => item.startTime)));
                endDate = new Date(Math.max(...scheduleItems.map(item => item.endTime)));
            }

            analysis.push({
                jobId: job.id,
                jobName: job.productName,
                quantity: job.quantity,
                dueDate: job.dueDate,
                priority: job.priority,
                ...leadTimeData,
                startDate: startDate,
                endDate: endDate,
                totalDays: startDate && endDate ? 
                    Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) : 0
            });
        });

        return analysis;
    }
}
