import amqp from 'amqplib';
import { injectChaos } from './chaos';
import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('service-b-meter');
const msgProcessedCounter = meter.createCounter('rabbitmq_messages_processed_total', {
    description: 'Total number of RMQ messages processed successfully',
});
const msgFailedCounter = meter.createCounter('rabbitmq_messages_failed_total', {
    description: 'Total number of RMQ messages failed (Chaos/DLQ)',
});

const RMQ_URL = process.env.RABBITMQ_URL || 'amqp://admin:admin123@rabbitmq-testbed:5672';
const QUEUE_NAME = 'tasks_queue';

async function startConsumer() {
    try {
        // Aguarda 10 segundos antes de conectar para dar tempo do RabbitMQ subir
        console.log('Waiting for RabbitMQ to initialize...');
        await new Promise(resolve => setTimeout(resolve, 10000));

        const connection = await amqp.connect(RMQ_URL);
        const channel = await connection.createChannel();
        
        await channel.prefetch(1); // Process one message at a time
        
        console.log('Service B (Consumer) connected. Waiting for messages...');

        channel.consume(QUEUE_NAME, async (msg) => {
            if (msg !== null) {
                try {
                    const content = JSON.parse(msg.content.toString());
                    console.log(`Processing message: ${content.timestamp}`);
                    
                    // Inject chaos (failures or latency)
                    await injectChaos();
                    
                    console.log(`Successfully processed message: ${content.timestamp}`);
                    msgProcessedCounter.add(1);
                    channel.ack(msg); // Acknowledge success
                } catch (error: any) {
                    console.error(`Error processing message: ${error.message}`);
                    msgFailedCounter.add(1);
                    // Rejeita a mensagem. Como a fila tem DLQ configurada (pelo Service A),
                    // a mensagem rejeitada será roteada para a DLQ.
                    channel.nack(msg, false, false);
                }
            }
        });
    } catch (error) {
        console.error('Failed to start Consumer:', error);
        process.exit(1);
    }
}

startConsumer();
