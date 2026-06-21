import amqp from 'amqplib';

const RMQ_URL = process.env.RABBITMQ_URL || 'amqp://admin:admin123@rabbitmq-testbed:5672';
const QUEUE_NAME = 'tasks_queue';

let channel: amqp.Channel;

export async function connectRabbitMQ() {
    try {
        const connection = await amqp.connect(RMQ_URL);
        channel = await connection.createChannel();
        
        // Assert queue with DLQ configuration
        await channel.assertExchange('dlx_exchange', 'direct', { durable: true });
        await channel.assertQueue('dlx_queue', { durable: true });
        await channel.bindQueue('dlx_queue', 'dlx_exchange', 'dlx_routing_key');

        await channel.assertQueue(QUEUE_NAME, {
            durable: true,
            deadLetterExchange: 'dlx_exchange',
            deadLetterRoutingKey: 'dlx_routing_key'
        });

        console.log('Connected to RabbitMQ');
    } catch (error) {
        console.error('RabbitMQ connection failed:', error);
        throw error;
    }
}

export async function publishMessage(payload: any): Promise<void> {
    if (!channel) throw new Error('RabbitMQ channel not initialized');
    
    const buffer = Buffer.from(JSON.stringify(payload));
    const success = channel.sendToQueue(QUEUE_NAME, buffer, { persistent: true });
    
    if (!success) {
        throw new Error('Message could not be published to queue');
    }
}
