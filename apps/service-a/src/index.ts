import express from 'express';
import { connectRabbitMQ } from './rabbitmq';
import { publishBreaker } from './breaker';
import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('service-a-meter');
const requestCounter = meter.createCounter('http_requests_total', {
    description: 'Total number of HTTP requests',
});
const errorCounter = meter.createCounter('http_errors_total', {
    description: 'Total number of HTTP errors',
});

const app = express();
app.use(express.json());

app.post('/produce', async (req, res) => {
    requestCounter.add(1, { route: '/produce' });
    try {
        const payload = { ...req.body, timestamp: Date.now() };
        // Passa a payload para o Circuit Breaker, que chamará o publishMessage
        await publishBreaker.fire(payload);
        res.status(202).json({ message: 'Message queued successfully' });
    } catch (error: any) {
        if (error.message.includes('Circuit breaker is open')) {
            errorCounter.add(1, { route: '/produce', type: 'circuit_breaker_open' });
            res.status(503).json({ error: 'Service Degraded: Fallback activated' });
        } else {
            errorCounter.add(1, { route: '/produce', type: 'internal_error' });
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
});

const PORT = process.env.PORT || 8080;

connectRabbitMQ().then(() => {
    app.listen(PORT, () => {
        console.log(`Service A (Producer) listening on port ${PORT}`);
    });
}).catch((err) => {
    console.error('Failed to start Service A:', err);
    process.exit(1);
});
