// Demo data for the application
const demoData = {
    resources: [
        {
            id: 'res-1',
            name: 'CNC Machine A',
            type: 'machine',
            availableHours: 16,
            setupTime: 0.5,
            capacity: null
        },
        {
            id: 'res-2',
            name: 'Assembly Line 1',
            type: 'workcenter',
            availableHours: 8,
            setupTime: 1,
            capacity: 50
        },
        {
            id: 'res-3',
            name: 'Quality Control Station',
            type: 'workcenter',
            availableHours: 8,
            setupTime: 0.25,
            capacity: null
        },
        {
            id: 'res-4',
            name: 'Packaging Station',
            type: 'workcenter',
            availableHours: 8,
            setupTime: 0.5,
            capacity: null
        }
    ],
    jobs: [
        {
            id: 'job-1',
            productName: 'Widget A',
            quantity: 100,
            dueDate: '2026-02-20',
            priority: 'high',
            operations: [
                { id: 'op-1', name: 'Cutting', resourceId: 'res-1', processingTime: 2 },
                { id: 'op-2', name: 'Assembly', resourceId: 'res-2', processingTime: 3 },
                { id: 'op-3', name: 'Quality Check', resourceId: 'res-3', processingTime: 1 }
            ]
        },
        {
            id: 'job-2',
            productName: 'Widget B',
            quantity: 50,
            dueDate: '2026-02-18',
            priority: 'urgent',
            operations: [
                { id: 'op-1', name: 'Cutting', resourceId: 'res-1', processingTime: 1.5 },
                { id: 'op-2', name: 'Assembly', resourceId: 'res-2', processingTime: 2 },
                { id: 'op-3', name: 'Packaging', resourceId: 'res-4', processingTime: 0.5 }
            ]
        },
        {
            id: 'job-3',
            productName: 'Widget C',
            quantity: 200,
            dueDate: '2026-02-25',
            priority: 'medium',
            operations: [
                { id: 'op-1', name: 'Cutting', resourceId: 'res-1', processingTime: 4 },
                { id: 'op-2', name: 'Assembly', resourceId: 'res-2', processingTime: 5 },
                { id: 'op-3', name: 'Quality Check', resourceId: 'res-3', processingTime: 2 },
                { id: 'op-4', name: 'Packaging', resourceId: 'res-4', processingTime: 1 }
            ]
        }
    ]
};
